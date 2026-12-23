import "server-only"

import { and, asc, eq, isNull, or } from "drizzle-orm"

import db from "@/db/drizzle"
import { appUser, provider } from "@/db/schema"
import { barbers, type Barber, type ImageRef } from "@/lib/content"

/** Someone clients can see and book. `id` is the public slug, never the database id. */
export type TeamMember = Omit<Barber, "image"> & { image?: ImageRef }

/** Who can be booked: marked as shown, and not switched off. Needs a left join on app_user. */
export const isOpenForBooking = and(eq(provider.isBookable, true), or(isNull(appUser.id), eq(appUser.isActive, true)))

/**
 * The team on the public site. Read when the home page is built, and again after the admin changes someone
 * (lib/actions/people.ts). If the database is down at that moment this throws, and visitors keep the last good page.
 */
export async function getTeam(): Promise<TeamMember[]> {
  // `next build` without a database, e.g. a fresh clone.
  if (!process.env.POSTGRESQL_URL) return barbers

  const rows = await db
    .select({ slug: provider.slug, name: provider.displayName, photo: provider.photo })
    .from(provider)
    .leftJoin(appUser, eq(appUser.id, provider.userId))
    .where(isOpenForBooking)
    .orderBy(asc(provider.sortOrder), asc(provider.displayName))

  return rows.map(({ slug, name, photo }) => {
    // Photo framing and specialty still live in lib/content.ts.
    const content = barbers.find((b) => b.id === slug)
    const alt = `${name}, on the Alpha King team`
    return {
      id: slug,
      name,
      specialty: content?.specialty,
      image: photo ? { ...(content?.image.src === photo ? content.image : { src: photo }), alt } : undefined,
    }
  })
}
