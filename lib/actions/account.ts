"use server"

import { redirect } from "next/navigation"

import { LoginRefused, signIn, signOut } from "@/auth"
import db from "@/db/drizzle"
import { audit } from "@/lib/audit"
import { homeForRole, LOCKOUT_MINUTES, MAX_FAILED_LOGINS } from "@/lib/auth/credentials"
import { changePassword, type PasswordErrors } from "@/lib/auth/password"
import { getCurrentUser, requireUser } from "@/lib/auth/session"
import { logError } from "@/lib/log"

const text = (form: FormData, name: string) => {
  const value = form.get(name)
  return typeof value === "string" ? value : ""
}

const LOGIN_ERRORS: Record<string, string> = {
  expired: "Your temporary password has expired. Ask the admin for a new one.",
  too_many: "Too many tries from this connection. Wait 15 minutes and try again.",
}
// The same words whether the name, the password or the account is the problem.
const LOGIN_REFUSED = `Those details aren't right. After ${MAX_FAILED_LOGINS} wrong tries, an account is locked for ${LOCKOUT_MINUTES} minutes.`

export type LoginState = { error?: string; identifier?: string }

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const identifier = text(form, "identifier").slice(0, 100)
  const password = text(form, "password")
  if (!identifier.trim() || !password) return { error: "Enter your phone number or username, and your password.", identifier }

  try {
    await signIn("credentials", { identifier, password, redirect: false })
  } catch (error) {
    if (error instanceof LoginRefused) return { error: LOGIN_ERRORS[error.code] ?? LOGIN_REFUSED, identifier }
    logError("Login failed", error)
    return { error: "We couldn't log you in just now. Check your connection and try again.", identifier }
  }
  // The login page knows who this is now, and sends them to the right place.
  const next = text(form, "next")
  redirect(next ? `/login?next=${encodeURIComponent(next)}` : "/login")
}

export type PasswordState = { errors?: PasswordErrors }

export async function updatePassword(_prev: PasswordState, form: FormData): Promise<PasswordState> {
  const user = await requireUser({ allowPasswordChangePending: true })
  const next = text(form, "next")
  const errors = await changePassword(user.id, { current: text(form, "current"), next, confirm: text(form, "confirm") })
  if (errors) return { errors }

  // Every session was just signed out, this one included: log this device back in.
  try {
    await signIn("credentials", { identifier: user.username, password: next, redirect: false })
  } catch {
    redirect("/login")
  }
  // Always a redirect: re-rendering this page now would still read the old cookie, and look signed out.
  redirect(user.mustChangePassword ? homeForRole(user.role) : "/account?changed=1")
}

export async function logout(): Promise<void> {
  const user = await getCurrentUser()
  if (user) await audit(db, { userId: user.id, action: "logout" })
  await signOut({ redirect: false })
  redirect("/login")
}
