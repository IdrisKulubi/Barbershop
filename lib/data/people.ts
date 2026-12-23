import "server-only"

import { asc, eq } from "drizzle-orm"
import { z } from "zod"

import db from "@/db/drizzle"
import { appUser, provider } from "@/db/schema"

// For the admin's screens only: call requireRole("admin") before these. Password hashes are never selected.

const personColumns = {
  id: provider.id,
  name: provider.displayName,
  photo: provider.photo,
  isBookable: provider.isBookable,
  login: {
    username: appUser.username,
    phone: appUser.phone,
    isActive: appUser.isActive,
    mustChangePassword: appUser.mustChangePassword,
    temporaryPasswordExpiresAt: appUser.temporaryPasswordExpiresAt,
    lastLoginAt: appUser.lastLoginAt,
  },
}

export async function listPeople() {
  const rows = await db
    .select(personColumns)
    .from(provider)
    .leftJoin(appUser, eq(appUser.id, provider.userId))
    .orderBy(asc(provider.sortOrder), asc(provider.displayName))
  return rows.map(withStatus)
}

export async function getPerson(id: string) {
  if (!z.uuid().safeParse(id).success) return null
  const [row] = await db
    .select(personColumns)
    .from(provider)
    .leftJoin(appUser, eq(appUser.id, provider.userId))
    .where(eq(provider.id, id))
    .limit(1)
  return row ? withStatus(row) : null
}

type Row = {
  id: string
  name: string
  photo: string | null
  isBookable: boolean
  login: {
    username: string
    phone: string | null
    isActive: boolean
    mustChangePassword: boolean
    temporaryPasswordExpiresAt: Date | null
    lastLoginAt: Date | null
  } | null
}
/** "waiting": has a temporary password and hasn't chosen their own yet. */
export type LoginStatus = "none" | "off" | "waiting" | "expired" | "ready"

function withStatus(row: Row) {
  const { login } = row
  let status: LoginStatus = "ready"
  if (!login) status = "none"
  else if (!login.isActive) status = "off"
  else if (login.mustChangePassword) {
    const until = login.temporaryPasswordExpiresAt
    status = until && until <= new Date() ? "expired" : "waiting"
  }
  return { ...row, status }
}

export type Person = ReturnType<typeof withStatus>
