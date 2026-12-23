import "server-only"

import { and, count, eq, gt, isNotNull, lt, sql } from "drizzle-orm"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { auditLog, booking, rateLimit, REMOVED_NAME } from "@/db/schema"
import { audit } from "@/lib/audit"
import { KEEP_MONTHS } from "@/lib/content"

// Clients' details aren't kept forever (/privacy). The booking itself stays, without anyone's name, for the statistics.

const withoutClient = { clientName: REMOVED_NAME, clientPhone: null, note: null, cancelTokenHash: null, updatedAt: sql`now()` }

type Options = { db?: DbOrTx; now?: Date }

/** Runs every night (app/api/cron/clean-up). Safe to run twice. */
export async function cleanUp({ db = defaultDb, now = new Date() }: Options = {}) {
  const cutoff = new Date(now)
  cutoff.setUTCMonth(cutoff.getUTCMonth() - KEEP_MONTHS)
  return db.transaction(async (tx) => {
    const bookings = await tx
      .update(booking)
      .set(withoutClient)
      .where(and(isNotNull(booking.clientPhone), lt(booking.startsAt, cutoff)))
      .returning({ id: booking.id })
    const log = await tx.delete(auditLog).where(lt(auditLog.at, cutoff)).returning({ id: auditLog.id })
    await tx.delete(rateLimit).where(lt(rateLimit.expiresAt, now))
    if (bookings.length) await audit(tx, { action: "clean_up", details: { bookings: bookings.length } })
    return { bookings: bookings.length, log: log.length }
  })
}

/** When a client asks: their name, phone and notes go from every booking made with the same number. */
export async function removeClient(adminId: string, bookingId: string, { db = defaultDb, now = new Date() }: Options = {}) {
  return db.transaction(async (tx) => {
    const [row] = await tx.select({ phone: booking.clientPhone }).from(booking).where(eq(booking.id, bookingId))
    if (!row?.phone) return { ok: false as const, reason: "gone" as const }
    const theirs = eq(booking.clientPhone, row.phone)
    const [{ ahead }] = await tx
      .select({ ahead: count() })
      .from(booking)
      .where(and(theirs, eq(booking.status, "booked"), gt(booking.startsAt, now)))
    if (ahead) return { ok: false as const, reason: "upcoming" as const }
    const rows = await tx.update(booking).set({ ...withoutClient, updatedById: adminId }).where(theirs).returning({ id: booking.id })
    await audit(tx, { userId: adminId, action: "client_remove", target: { type: "booking", id: bookingId }, details: { bookings: rows.length } })
    return { ok: true as const, count: rows.length }
  })
}
