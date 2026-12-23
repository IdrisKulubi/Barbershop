import "server-only"

import bcrypt from "bcryptjs"
import { and, eq, isNull, lte, or, sql } from "drizzle-orm"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { appUser, type AppUser } from "@/db/schema"
import { audit } from "@/lib/audit"
import { hashKey, takeAttempt } from "@/lib/rate-limit"
import { LOCKOUT_MINUTES, MAX_FAILED_LOGINS, parseLoginIdentifier } from "./credentials"

export type LoginResult =
  | { ok: true; user: AppUser }
  /** "invalid" covers a wrong name, a wrong password, a locked and a switched-off account: they must look the same. */
  | { ok: false; reason: "invalid" | "expired" | "too_many" }

// Checked when there is no account to check, so an unknown name takes as long as a wrong password.
const DUMMY_HASH = "$2b$12$iriw.ZFzUfTzsaaH/6wyjuuyWaZNQn0dRfIGF5bQ39pAIvy3g2Ptq"

export async function attemptLogin(
  input: { identifier: string; password: string; address: string },
  db: DbOrTx = defaultDb
): Promise<LoginResult> {
  // Generous: the whole shop may share one connection. The per-account lock does the fine work.
  const allowed = await takeAttempt(db, { scope: "login", value: input.address, max: 30, windowMinutes: 15 })
  if (!allowed) return { ok: false, reason: "too_many" }

  // Scrambled, so the log can show many failures from one place without storing the address itself.
  const source = hashKey("login", input.address)
  const parsed = parseLoginIdentifier(input.identifier)

  // The try is counted (and the account locked, on the 5th) BEFORE the password is checked, in one statement.
  // So a burst of parallel guesses gets 5 tries in total, not 5 each.
  const failures = sql`(case when ${appUser.lockedUntil} is null then ${appUser.failedLoginCount} else 0 end + 1)`
  const [user] = parsed
    ? await db
        .update(appUser)
        .set({
          failedLoginCount: failures,
          lockedUntil: sql`case when ${failures} >= ${MAX_FAILED_LOGINS} then now() + make_interval(mins => ${LOCKOUT_MINUTES}) end`,
        })
        .where(
          and(
            parsed.kind === "phone"
              ? eq(appUser.phone, parsed.value)
              : eq(sql`lower(${appUser.username})`, parsed.value),
            or(isNull(appUser.lockedUntil), lte(appUser.lockedUntil, sql`now()`))
          )
        )
        .returning()
    : []

  const passwordOk = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH)

  if (!user || !passwordOk || !user.isActive) {
    await audit(db, {
      userId: user?.id,
      action: "login_failed",
      details: { source, reason: !user ? "unknown_or_locked" : !user.isActive ? "switched_off" : "wrong_password", locked: !!user?.lockedUntil },
    })
    return { ok: false, reason: "invalid" }
  }

  // Safe to say: only someone holding the temporary password can see this.
  const expired =
    user.mustChangePassword && user.temporaryPasswordExpiresAt !== null && user.temporaryPasswordExpiresAt <= new Date()

  const [fresh] = await db
    .update(appUser)
    .set({ failedLoginCount: 0, lockedUntil: null, ...(expired ? {} : { lastLoginAt: sql`now()` }) })
    // Not if the password was changed or the account switched off while this ran.
    .where(and(eq(appUser.id, user.id), eq(appUser.sessionVersion, user.sessionVersion), eq(appUser.isActive, true)))
    .returning()
  if (!fresh) return { ok: false, reason: "invalid" }

  await audit(db, { userId: user.id, action: expired ? "login_failed" : "login", details: expired ? { source, reason: "temporary_expired" } : undefined })
  return expired ? { ok: false, reason: "expired" } : { ok: true, user: fresh }
}
