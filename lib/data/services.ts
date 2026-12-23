import "server-only"

import { asc } from "drizzle-orm"

import db from "@/db/drizzle"
import { service } from "@/db/schema"
import { services as content, type Service } from "@/lib/content"

/** Every service with its price, minutes and on/off, for the admin's screens. */
export const listServices = () => db.select().from(service).orderBy(asc(service.sortOrder), asc(service.name))

/**
 * What the public site offers: the admin's prices and minutes from the database, photos and descriptions from
 * lib/content.ts. Read when the home page is built, and again when the admin changes a service.
 */
export async function getServices(): Promise<Service[]> {
  // `next build` without a database, e.g. a fresh clone.
  if (!process.env.POSTGRESQL_URL) return content
  const rows = await listServices()
  return rows.flatMap((row) => {
    const known = content.find((s) => s.id === row.id)
    if (!row.isActive || !known) return []
    return { ...known, name: row.name, durationMin: row.durationMin, priceKsh: row.priceKsh ?? undefined }
  })
}
