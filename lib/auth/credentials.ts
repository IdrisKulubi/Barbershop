// Login rules that don't touch the database. Pure, so they are tested in credentials.test.ts.

import { normalizeKenyanPhone } from "@/lib/booking"

export const BCRYPT_COST = 12
export const PASSWORD_MIN_LENGTH = 8
/** bcrypt ignores everything after 72 bytes, so longer passwords are refused rather than silently cut. */
const PASSWORD_MAX_BYTES = 72

export const MAX_FAILED_LOGINS = 5
export const LOCKOUT_MINUTES = 15
export const TEMPORARY_PASSWORD_HOURS = 48

export const USERNAME_RE = /^[a-z][a-z0-9._-]{2,31}$/

export type LoginIdentifier = { kind: "phone"; value: string } | { kind: "username"; value: string }

/** What was typed in the login box: a Kenyan phone number in any usual form, or a username. */
export function parseLoginIdentifier(input: string): LoginIdentifier | null {
  const phone = normalizeKenyanPhone(input)
  if (phone) return { kind: "phone", value: phone }
  const username = input.trim().toLowerCase()
  return USERNAME_RE.test(username) ? { kind: "username", value: username } : null
}

const COMMON = ["password", "12345678", "qwerty", "alphaking", "barber", "kasarani", "nairobi"]

/** The first thing wrong with a new password, in plain words, or null when it's fine. */
export function passwordProblem(password: string, username?: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Use at least ${PASSWORD_MIN_LENGTH} characters.`
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) return "That password is too long."
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return "Use both letters and numbers."
  const lower = password.toLowerCase()
  if (username && lower.includes(username.toLowerCase())) return "Don't use your username in your password."
  // "password1", "alphaking2026": a common word plus a few extras is one of the first guesses.
  if (COMMON.some((w) => lower.includes(w) && lower.length - w.length < 5)) return "That's too easy to guess. Try something else."
  return null
}

export type AppRole = "admin" | "provider"

export const homeForRole = (role: AppRole) => (role === "admin" ? "/admin" : "/provider")

/** Where to go after login. Only this person's own pages: never another site, never a page they can't open. */
export function afterLogin(next: unknown, role: AppRole): string {
  const home = homeForRole(role)
  if (typeof next !== "string") return home
  const allowed = new RegExp(`^(${home}|/account)(/[a-z0-9/-]*)?$`)
  return allowed.test(next) ? next : home
}
