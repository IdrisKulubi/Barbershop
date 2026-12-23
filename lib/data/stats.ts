import "server-only"

import { and, eq, gte, isNull, lt } from "drizzle-orm"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { booking, provider, service } from "@/db/schema"
import { addDays, instantOf, shopTimeOf } from "@/lib/booking"
import { daysOf, RANGES, summarise, type Range, type StatRow } from "@/lib/stats"

// For the admin only: call requireRole("admin") before these.

export async function getStats(range: Range, { db = defaultDb, now = new Date() }: { db?: DbOrTx; now?: Date } = {}) {
  const today = shopTimeOf(now).dateKey
  const days = daysOf(range, today)
  const [rows, unpriced] = await Promise.all([
    db
      .select({
        startsAt: booking.startsAt,
        serviceName: booking.serviceName,
        personName: provider.displayName,
        providerId: booking.providerId,
        takenAt: booking.takenAt,
        status: booking.status,
        priceKsh: booking.priceKsh,
      })
      .from(booking)
      .leftJoin(provider, eq(provider.id, booking.providerId))
      .where(
        and(
          // The same number of days before, to compare with.
          gte(booking.startsAt, instantOf(addDays(days[0], -RANGES[range]), "00:00")),
          lt(booking.startsAt, instantOf(addDays(today, 1), "00:00"))
        )
      ),
    db.select({ id: service.id }).from(service).where(and(eq(service.isActive, true), isNull(service.priceKsh))).limit(1),
  ])
  const all = rows.map(
    ({ startsAt, providerId, takenAt, ...r }): StatRow => ({
      ...r,
      ...shopTimeOf(startsAt),
      byName: providerId !== null && takenAt === null,
    })
  )
  const stats = summarise(all.filter((r) => r.dateKey >= days[0]), days)
  return {
    ...stats,
    /** Hidden until every service has a real price: a part would look like the whole. */
    revenue: unpriced.length ? null : stats.revenue,
    before: all.filter((r) => r.dateKey < days[0] && r.status !== "cancelled").length,
  }
}
export type DashboardStats = Awaited<ReturnType<typeof getStats>>
