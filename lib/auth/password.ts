import "server-only"

import bcrypt from "bcryptjs"
import { and, eq, sql } from "drizzle-orm"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { appUser } from "@/db/schema"
import { audit } from "@/lib/audit"
import { takeAttempt } from "@/lib/rate-limit"
import { BCRYPT_COST, passwordProblem } from "./credentials"

export type PasswordErrors = { current?: string; next?: string; confirm?: string }

/**
 * Sets someone's own new password and signs them out everywhere (session version goes up).
 * Returns the errors to show, or null when it's done. `current` isn't asked for right after a temporary password.
 */
export async function changePassword(
  userId: string,
  input: { current: string; next: string; confirm: string },
  db: DbOrTx = defaultDb
): Promise<PasswordErrors | null> {
  const [user] = await db.select().from(appUser).where(eq(appUser.id, userId)).limit(1)
  if (!user || !user.isActive) return { next: "This account can't be changed. Ask the admin." }

  const errors: PasswordErrors = {}
  const problem = passwordProblem(input.next, user.username)
  if (problem) errors.next = problem
  else if (input.next !== input.confirm) errors.confirm = "The two passwords don't match."
  if (!user.mustChangePassword && !input.current) errors.current = "Enter your current password."
  if (Object.keys(errors).length) return errors

  if (!user.mustChangePassword) {
    // Someone holding an unlocked phone shouldn't be able to guess the current password here either.
    const allowed = await takeAttempt(db, { scope: "password", value: user.id, max: 10, windowMinutes: 15 })
    if (!allowed) return { current: "Too many tries. Wait 15 minutes and try again." }
    if (!(await bcrypt.compare(input.current, user.passwordHash))) return { current: "That isn't your current password." }
  }
  if (await bcrypt.compare(input.next, user.passwordHash)) return { next: "Choose a different password from the last one." }

  const passwordHash = await bcrypt.hash(input.next, BCRYPT_COST)
  return db.transaction(async (tx) => {
    const changed = await tx
      .update(appUser)
      .set({
        passwordHash,
        mustChangePassword: false,
        temporaryPasswordExpiresAt: null,
        sessionVersion: sql`${appUser.sessionVersion} + 1`,
        updatedAt: sql`now()`,
      })
      // If the admin reset it in the meantime, the reset wins.
      .where(and(eq(appUser.id, user.id), eq(appUser.sessionVersion, user.sessionVersion)))
      .returning({ id: appUser.id })
    if (!changed.length) return { next: "Your password was reset while you were typing. Log in again." }
    await audit(tx, { userId: user.id, action: "password_change", target: { type: "user", id: user.id } })
    return null
  })
}
