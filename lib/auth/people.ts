import "server-only"

import { randomInt } from "node:crypto"
import bcrypt from "bcryptjs"
import { and, eq, like, sql } from "drizzle-orm"
import { z } from "zod"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { appUser, provider } from "@/db/schema"
import { audit } from "@/lib/audit"
import { normalizeKenyanPhone } from "@/lib/booking"
import { BCRYPT_COST, TEMPORARY_PASSWORD_HOURS, USERNAME_RE } from "./credentials"

// What the admin can do to the team's accounts. The caller (lib/actions/people.ts) has already checked that `adminId`
// is an admin. Everything here only touches providers: an admin's account can't be reset, edited or switched off from
// the site, so nobody can lock the owner out. `pnpm db:owner` looks after admins.

export type PersonErrors = { name?: string; username?: string; phone?: string; form?: string }
/** Shown to the admin once. Never stored or logged. */
export type NewLogin = { name: string; username: string; password: string }
export type Result<T = object> = ({ ok: true } & T) | { ok: false; errors: PersonErrors }

const fail = (errors: PersonErrors) => ({ ok: false as const, errors })
const GONE = fail({ form: "This person can't be changed. Go back to the list and try again." })

// ---------- Checking what was typed ----------

const nameField = z
  .string()
  .transform((s) => s.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(2, "Enter their name.").max(40, "Use 40 characters or fewer.").regex(/^[\p{L}\p{M}][\p{L}\p{M}' .’-]*$/u, "Use letters only."))
const usernameField = z
  .string()
  .transform((s) => s.trim().toLowerCase())
  .pipe(z.string().regex(USERNAME_RE, "Use 3 to 32 letters or numbers, starting with a letter, no spaces."))
/** Optional: null when left empty. */
const phoneField = z.string().transform((s, ctx) => {
  if (!s.trim()) return null
  const phone = normalizeKenyanPhone(s)
  if (!phone) ctx.addIssue({ code: "custom", message: "Enter a Kenyan mobile number, like 0712 345 678." })
  return phone
})

const loginInput = z.object({ username: usernameField, phone: phoneField })
const personInput = loginInput.extend({ name: nameField })
export type LoginInput = z.input<typeof loginInput>
export type PersonInput = z.input<typeof personInput>

function errorsOf(error: z.ZodError): PersonErrors {
  const errors: PersonErrors = {}
  for (const issue of error.issues) errors[issue.path[0] as keyof PersonErrors] ??= issue.message
  return errors
}

/** Two people with the same username or phone: the database refuses, and this puts the message on the right field. */
function takenError(error: unknown) {
  for (let e = error; e instanceof Error; e = e.cause) {
    const constraint = "constraint" in e ? e.constraint : undefined
    if (constraint === "app_user_username_uq") return fail({ username: "Someone already has this username." })
    if (constraint === "app_user_phone_uq") return fail({ phone: "Someone already has this phone number." })
    // Two people with the same name added at the same moment.
    if (constraint === "provider_slug_uq") return fail({ form: "That didn't save. Try again." })
  }
  throw error
}

// ---------- Temporary passwords ----------

// No 0/o, 1/l/i or other pairs that look alike on paper.
const LETTERS = "abcdefghjkmnpqrstuvwxyz"
const DIGITS = "23456789"

/** Like "kmrtp4-hqwze7": easy to read out, about 51 bits of chance. */
export function generateTemporaryPassword(): string {
  const pick = (from: string) => from[randomInt(from.length)]
  const half = () => Array.from({ length: 5 }, () => pick(LETTERS)).join("") + pick(DIGITS)
  return `${half()}-${half()}`
}

async function temporaryPassword() {
  const password = generateTemporaryPassword()
  return {
    password,
    columns: {
      passwordHash: await bcrypt.hash(password, BCRYPT_COST),
      mustChangePassword: true,
      temporaryPasswordExpiresAt: sql`now() + make_interval(hours => ${TEMPORARY_PASSWORD_HOURS})`,
    },
  }
}

// ---------- Adding ----------

async function freeSlug(tx: DbOrTx, name: string) {
  const base =
    name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "person"
  const used = new Set((await tx.select({ slug: provider.slug }).from(provider).where(like(provider.slug, `${base}%`))).map((r) => r.slug))
  if (!used.has(base)) return base
  for (let n = 2; ; n++) if (!used.has(`${base}-${n}`)) return `${base}-${n}`
}

/** A new team member: public profile and login together. */
export async function addPerson(
  adminId: string,
  input: PersonInput & { isBookable: boolean },
  db: DbOrTx = defaultDb
): Promise<Result<{ login: NewLogin; providerId: string }>> {
  const parsed = personInput.safeParse(input)
  if (!parsed.success) return fail(errorsOf(parsed.error))
  const { name, username, phone } = parsed.data
  const temporary = await temporaryPassword()
  try {
    return await db.transaction(async (tx) => {
      const [user] = await tx
        .insert(appUser)
        .values({ username, phone, fullName: name, role: "provider", ...temporary.columns })
        .returning({ id: appUser.id })
      const [profile] = await tx
        .insert(provider)
        .values({
          userId: user.id,
          slug: await freeSlug(tx, name),
          displayName: name,
          isBookable: input.isBookable,
          sortOrder: sql`(select coalesce(max(${provider.sortOrder}), -1) + 1 from ${provider})`,
        })
        .returning({ id: provider.id })
      await audit(tx, { userId: adminId, action: "user_create", target: { type: "user", id: user.id } })
      return { ok: true as const, providerId: profile.id, login: { name, username, password: temporary.password } }
    })
  } catch (error) {
    return takenError(error)
  }
}

/** A login for someone who is already on the site. */
export async function giveLogin(
  adminId: string,
  providerId: string,
  input: LoginInput,
  db: DbOrTx = defaultDb
): Promise<Result<{ login: NewLogin }>> {
  const parsed = loginInput.safeParse(input)
  if (!parsed.success) return fail(errorsOf(parsed.error))
  const { username, phone } = parsed.data
  const temporary = await temporaryPassword()
  try {
    return await db.transaction(async (tx) => {
      // Locked, so two taps can't make two logins.
      const [profile] = await tx.select().from(provider).where(eq(provider.id, providerId)).for("update")
      if (!profile || profile.userId) return GONE
      const [user] = await tx
        .insert(appUser)
        .values({ username, phone, fullName: profile.displayName, role: "provider", ...temporary.columns })
        .returning({ id: appUser.id })
      await tx.update(provider).set({ userId: user.id, updatedAt: sql`now()` }).where(eq(provider.id, providerId))
      await audit(tx, { userId: adminId, action: "user_create", target: { type: "user", id: user.id } })
      return { ok: true as const, login: { name: profile.displayName, username, password: temporary.password } }
    })
  } catch (error) {
    return takenError(error)
  }
}

// ---------- Changing ----------

/** The provider and their login, or null for anyone who isn't a provider. */
async function findPerson(tx: DbOrTx, providerId: string) {
  const [row] = await tx
    .select({ profile: provider, user: { id: appUser.id, username: appUser.username, role: appUser.role, isActive: appUser.isActive } })
    .from(provider)
    .leftJoin(appUser, eq(appUser.id, provider.userId))
    .where(eq(provider.id, providerId))
    .limit(1)
  return !row || (row.user && row.user.role !== "provider") ? null : row
}

/** Username and phone are only used for someone who has a login. */
export async function editPerson(
  adminId: string,
  providerId: string,
  input: PersonInput & { isBookable: boolean },
  db: DbOrTx = defaultDb
): Promise<Result> {
  try {
    return await db.transaction(async (tx) => {
      const person = await findPerson(tx, providerId)
      if (!person) return GONE
      const parsed = (person.user ? personInput : z.object({ name: nameField })).safeParse(input)
      if (!parsed.success) return fail(errorsOf(parsed.error))
      const { name, ...login } = parsed.data

      await tx
        .update(provider)
        .set({ displayName: name, isBookable: input.isBookable, updatedAt: sql`now()` })
        .where(eq(provider.id, providerId))
      if (person.user) {
        await tx
          .update(appUser)
          .set({ fullName: name, ...login, updatedAt: sql`now()` })
          .where(eq(appUser.id, person.user.id))
      }
      await audit(tx, { userId: adminId, action: "person_edit", target: { type: "provider", id: providerId } })
      return { ok: true as const }
    })
  } catch (error) {
    return takenError(error)
  }
}

/** Switched off: signed out everywhere, can't log in, and gone from the site (lib/data/team.ts). Past bookings stay. */
export async function setPersonActive(
  adminId: string,
  providerId: string,
  active: boolean,
  db: DbOrTx = defaultDb
): Promise<Result> {
  return db.transaction(async (tx) => {
    const person = await findPerson(tx, providerId)
    if (!person?.user) return GONE
    if (person.user.isActive === active) return { ok: true as const }
    await tx
      .update(appUser)
      .set({ isActive: active, sessionVersion: sql`${appUser.sessionVersion} + 1`, updatedAt: sql`now()` })
      .where(and(eq(appUser.id, person.user.id), eq(appUser.role, "provider")))
    await audit(tx, { userId: adminId, action: active ? "user_on" : "user_off", target: { type: "user", id: person.user.id } })
    return { ok: true as const }
  })
}

/** For a forgotten password: a new temporary one, and signed out everywhere. Also ends a lockout. */
export async function resetPassword(
  adminId: string,
  providerId: string,
  db: DbOrTx = defaultDb
): Promise<Result<{ login: NewLogin }>> {
  const temporary = await temporaryPassword()
  return db.transaction(async (tx) => {
    const person = await findPerson(tx, providerId)
    if (!person?.user?.isActive) return GONE
    await tx
      .update(appUser)
      .set({
        ...temporary.columns,
        failedLoginCount: 0,
        lockedUntil: null,
        sessionVersion: sql`${appUser.sessionVersion} + 1`,
        updatedAt: sql`now()`,
      })
      .where(and(eq(appUser.id, person.user.id), eq(appUser.role, "provider")))
    await audit(tx, { userId: adminId, action: "password_reset", target: { type: "user", id: person.user.id } })
    return {
      ok: true as const,
      login: { name: person.profile.displayName, username: person.user.username, password: temporary.password },
    }
  })
}
