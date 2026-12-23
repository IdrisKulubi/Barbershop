import "server-only"

import { cache } from "react"
import { eq } from "drizzle-orm"
import { forbidden, redirect } from "next/navigation"
import { z } from "zod"

import { auth } from "@/auth"
import db from "@/db/drizzle"
import { appUser, provider } from "@/db/schema"
import type { AppRole } from "./credentials"

/** What the app may know about the person signed in. The password hash never leaves this file's query. */
export type CurrentUser = {
  id: string
  username: string
  fullName: string
  role: AppRole
  mustChangePassword: boolean
  sessionVersion: number
  /** The public profile whose bookings they see. Empty for the admin. */
  providerId: string | null
}

/** Read fresh from the database on every request. Null when signed out, switched off, or signed out by a reset. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth()
  const id = z.uuid().safeParse(session?.user?.id)
  if (!session || !id.success) return null

  const [row] = await db
    .select({
      id: appUser.id,
      username: appUser.username,
      fullName: appUser.fullName,
      role: appUser.role,
      isActive: appUser.isActive,
      mustChangePassword: appUser.mustChangePassword,
      sessionVersion: appUser.sessionVersion,
      providerId: provider.id,
    })
    .from(appUser)
    .leftJoin(provider, eq(provider.userId, appUser.id))
    .where(eq(appUser.id, id.data))
    .limit(1)

  if (!row || !row.isActive || row.sessionVersion !== session.user.sessionVersion) return null
  return {
    id: row.id,
    username: row.username,
    fullName: row.fullName,
    role: row.role,
    mustChangePassword: row.mustChangePassword,
    sessionVersion: row.sessionVersion,
    providerId: row.providerId,
  }
})

/**
 * Call at the top of every staff page AND every staff server action. A layout check is not enough: layouts don't
 * re-run on navigation, and actions can be called directly.
 */
export async function requireUser(opts: { allowPasswordChangePending?: boolean } = {}): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (user.mustChangePassword && !opts.allowPasswordChangePending) redirect("/change-password")
  return user
}

/** Like requireUser, and answers 403 for any other role. */
export async function requireRole(role: AppRole): Promise<CurrentUser> {
  const user = await requireUser()
  if (user.role !== role) forbidden()
  return user
}
