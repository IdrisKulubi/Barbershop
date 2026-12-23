// The admin's people rules against the real database (`pnpm test:db`). Always rolled back.
import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, describe, expect, it } from "vitest"

import { attemptLogin } from "@/lib/auth/login"
import { changePassword } from "@/lib/auth/password"
import { addPerson, editPerson, generateTemporaryPassword, giveLogin, resetPassword, setPersonActive } from "@/lib/auth/people"
import { isOpenForBooking } from "@/lib/data/team"
import { appUser, auditLog, provider } from "./schema"
import { pool, rolledBack, type Tx } from "./test-utils"

afterAll(() => pool.end())

/** Different per test: two open transactions adding the same name would wait for each other. */
const personName = () => `Test ${randomUUID().replace(/[^a-f]/g, "")}x`
const name = () => `t${randomUUID().slice(0, 12)}`
async function setup(tx: Tx) {
  const [admin] = await tx
    .insert(appUser)
    .values({ username: name(), fullName: "Admin", role: "admin", passwordHash: "x", mustChangePassword: false })
    .returning()
  const add = async (extra = {}) => {
    const result = await addPerson(admin.id, { name: personName(), username: name(), phone: "", isBookable: true, ...extra }, tx)
    if (!result.ok) throw new Error(JSON.stringify(result.errors))
    return result
  }
  const login = (l: { username: string; password: string }) =>
    attemptLogin({ identifier: l.username, password: l.password, address: admin.id }, tx)
  const userOf = async (providerId: string) =>
    (await tx.select({ user: appUser }).from(appUser).innerJoin(provider, eq(provider.userId, appUser.id)).where(eq(provider.id, providerId)))[0].user
  const onSite = async (providerId: string) =>
    (await tx.select({ id: provider.id }).from(provider).leftJoin(appUser, eq(appUser.id, provider.userId)).where(isOpenForBooking)).some((r) => r.id === providerId)
  return { admin, add, login, userOf, onSite }
}

describe.concurrent("people", () => {
  it("adds someone who can log in once with a temporary password and is on the site", () =>
    rolledBack(async (tx) => {
      const { add, login, userOf, onSite } = await setup(tx)
      const one = await add({ name: "  Zed   O'Test " })
      expect(one.login.name).toBe("Zed O'Test")
      expect(await login(one.login)).toMatchObject({ ok: true, user: { mustChangePassword: true, role: "provider" } })
      const hours = ((await userOf(one.providerId)).temporaryPasswordExpiresAt!.getTime() - Date.now()) / 3_600_000
      expect(hours).toBeGreaterThan(47.9)
      expect(hours).toBeLessThanOrEqual(48.1)
      expect(await onSite(one.providerId)).toBe(true)

      // Same name twice is fine: the public id differs.
      const two = await add({ name: "Zed O'Test" })
      const slugs = await tx.select({ slug: provider.slug }).from(provider).where(eq(provider.displayName, "Zed O'Test"))
      expect(new Set(slugs.map((s) => s.slug)).size).toBe(2)
      expect(two.login.password).not.toBe(one.login.password)
    }))

  it("puts a taken username or phone, or a bad value, on the right field", () =>
    rolledBack(async (tx) => {
      const { admin, add } = await setup(tx)
      const first = await add({ phone: "0799 999 911" })
      const tryAdd = (extra: object) =>
        addPerson(admin.id, { name: "Other", username: name(), phone: "", isBookable: true, ...extra }, tx)
      expect(await tryAdd({ username: first.login.username.toUpperCase() })).toMatchObject({ ok: false, errors: { username: expect.any(String) } })
      expect(await tryAdd({ phone: "+254799999911" })).toMatchObject({ ok: false, errors: { phone: expect.any(String) } })
      expect(await tryAdd({ name: "<b>x</b>", username: "a b", phone: "12" })).toMatchObject({
        ok: false,
        errors: { name: expect.any(String), username: expect.any(String), phone: expect.any(String) },
      })
    }))

  it("switching off signs out, blocks login and leaves the site; switching on undoes it", () =>
    rolledBack(async (tx) => {
      const { admin, add, login, userOf, onSite } = await setup(tx)
      const p = await add()
      const before = (await userOf(p.providerId)).sessionVersion
      expect(await setPersonActive(admin.id, p.providerId, false, tx)).toEqual({ ok: true })
      expect((await userOf(p.providerId)).sessionVersion).toBeGreaterThan(before)
      expect(await login(p.login)).toMatchObject({ ok: false })
      expect(await onSite(p.providerId)).toBe(false)
      expect(await resetPassword(admin.id, p.providerId, tx)).toMatchObject({ ok: false })

      await setPersonActive(admin.id, p.providerId, true, tx)
      expect(await login(p.login)).toMatchObject({ ok: true })
      expect(await onSite(p.providerId)).toBe(true)
    }))

  it("reset replaces the password, signs out and ends a lockout, without logging the password", () =>
    rolledBack(async (tx) => {
      const { admin, add, login, userOf } = await setup(tx)
      const p = await add()
      const own = "mango tree 42"
      const { id } = await userOf(p.providerId)
      expect(await changePassword(id, { current: "", next: own, confirm: own }, tx)).toBeNull()
      const before = (await userOf(p.providerId)).sessionVersion
      await tx.update(appUser).set({ lockedUntil: new Date(Date.now() + 60_000), failedLoginCount: 5 }).where(eq(appUser.id, id))

      const reset = await resetPassword(admin.id, p.providerId, tx)
      if (!reset.ok) throw new Error("not reset")
      expect((await userOf(p.providerId)).sessionVersion).toBeGreaterThan(before)
      expect(await login({ username: p.login.username, password: own })).toMatchObject({ ok: false })
      expect(await login(reset.login)).toMatchObject({ ok: true, user: { mustChangePassword: true } })

      const log = JSON.stringify(await tx.select().from(auditLog).where(eq(auditLog.targetId, id)))
      expect(log).toContain("password_reset")
      expect(log).not.toContain(reset.login.password)
      expect(log).not.toContain(p.login.password)
    }))

  it("gives an existing profile one login, never two", () =>
    rolledBack(async (tx) => {
      const { admin, login } = await setup(tx)
      const [profile] = await tx.insert(provider).values({ slug: name(), displayName: "Old Hand" }).returning()
      const give = () => giveLogin(admin.id, profile.id, { username: name(), phone: "" }, tx)
      const first = await give()
      if (!first.ok) throw new Error("no login")
      expect(await login(first.login)).toMatchObject({ ok: true })
      expect(await give()).toMatchObject({ ok: false })
    }))

  it("edits a person, and can take them off the site", () =>
    rolledBack(async (tx) => {
      const { admin, add, userOf, onSite } = await setup(tx)
      const p = await add()
      const input = { name: "New Name", username: name(), phone: "0799 999 912", isBookable: false }
      expect(await editPerson(admin.id, p.providerId, input, tx)).toEqual({ ok: true })
      expect(await userOf(p.providerId)).toMatchObject({ fullName: "New Name", username: input.username, phone: "+254799999912" })
      expect(await onSite(p.providerId)).toBe(false)
    }))

  it("can't touch an admin, even through a profile linked to one", () =>
    rolledBack(async (tx) => {
      const { admin } = await setup(tx)
      const [profile] = await tx.insert(provider).values({ slug: name(), displayName: "Owner", userId: admin.id }).returning()
      const input = { name: "Hacked", username: name(), phone: "", isBookable: true }
      for (const result of [
        await setPersonActive(admin.id, profile.id, false, tx),
        await resetPassword(admin.id, profile.id, tx),
        await editPerson(admin.id, profile.id, input, tx),
        await giveLogin(admin.id, profile.id, input, tx),
      ]) {
        expect(result).toMatchObject({ ok: false })
      }
      expect((await tx.select().from(appUser).where(eq(appUser.id, admin.id)))[0]).toEqual(admin)
    }))
})

it("makes temporary passwords that are different and easy to read", () => {
  const made = Array.from({ length: 500 }, generateTemporaryPassword)
  expect(new Set(made).size).toBe(500)
  for (const p of made) expect(p).toMatch(/^[a-hjkmnp-z]{5}[2-9]-[a-hjkmnp-z]{5}[2-9]$/)
})
