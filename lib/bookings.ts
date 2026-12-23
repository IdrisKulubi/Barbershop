import "server-only"

import { createHash, createHmac, randomInt } from "node:crypto"
import { and, count, eq, gt, gte, lt, sql } from "drizzle-orm"
import { z } from "zod"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { appUser, booking, provider, service, type BookingStatus } from "@/db/schema"
import { audit } from "@/lib/audit"
import { freeTimes } from "@/lib/availability"
import { addDays, instantOf, isBookableDay, normalizeKenyanPhone, shopTimeOf, slotsFor } from "@/lib/booking"
import { shop } from "@/lib/content"
import { isOpenForBooking } from "@/lib/data/team"
import { takeAttempt } from "@/lib/rate-limit"

// Clients' bookings (BOOKING-PLAN.md §2). Clients have no account: a private link opens their own booking.

const MAX_UPCOMING_PER_PHONE = 3

// ---------- Free times ----------

/** A real date: "2026-02-31" and "2026-13-01" are refused. */
const dayKey = z.iso.date()
const wantedInput = z.object({
  serviceId: z.string().min(1).max(60),
  /** The person's public id, or "any". */
  person: z.string().min(1).max(80),
  dateKey: dayKey,
})
export type WantedInput = z.input<typeof wantedInput>

/** Everything needed to say which times are free that day. Null when the service or person isn't offered. */
async function dayFor(db: DbOrTx, { serviceId, person, dateKey }: WantedInput, now: Date) {
  const [chosen] = await db.select().from(service).where(and(eq(service.id, serviceId), eq(service.isActive, true)))
  const open = await db
    .select({ id: provider.id, slug: provider.slug, name: provider.displayName })
    .from(provider)
    .leftJoin(appUser, eq(appUser.id, provider.userId))
    .where(isOpenForBooking)
  const wanted = person === "any" ? null : open.find((p) => p.slug === person)
  if (!chosen || wanted === undefined) return null

  const taken = await db
    .select({ startsAt: booking.startsAt, providerId: booking.providerId })
    .from(booking)
    .where(
      and(
        eq(booking.status, "booked"),
        gte(booking.startsAt, instantOf(dateKey, "00:00")),
        lt(booking.startsAt, instantOf(addDays(dateKey, 1), "00:00"))
      )
    )
  const slots = slotsFor(dateKey, { hours: shop.hours, now, timeZone: shop.timezone, durationMin: chosen.durationMin })
  const free = freeTimes(
    slots.filter((s) => !s.disabled).map((s) => s.time),
    taken.map((t) => ({ time: shopTimeOf(t.startsAt).time, providerId: t.providerId })),
    new Set(open.map((p) => p.id)),
    wanted?.id ?? null
  )
  return { service: chosen, provider: wanted, free }
}

/** Free start times on a day, or null when the question itself makes no sense. */
export async function getFreeTimes(input: unknown, { db = defaultDb, now = new Date() }: { db?: DbOrTx; now?: Date } = {}) {
  const parsed = wantedInput.safeParse(input)
  if (!parsed.success) return null
  // Closed, past or too far ahead: answered without asking the database.
  if (!isBookableDay(parsed.data.dateKey, { hours: shop.hours, now, timeZone: shop.timezone })) return []
  return (await dayFor(db, parsed.data, now))?.free ?? null
}

// ---------- Booking ----------

const bookingInput = wantedInput.extend({
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  name: z
    .string()
    .transform((s) => s.replace(/[\p{C}\s]+/gu, " ").trim())
    .pipe(z.string().min(2).max(80)),
  phone: z.string().max(30).transform((s, ctx) => {
    const phone = normalizeKenyanPhone(s)
    if (!phone) ctx.addIssue({ code: "custom", message: "phone" })
    return phone ?? ""
  }),
  note: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().max(200)),
  /** Random, made in the browser. Sending the same one twice (bad connection) gives the same booking, not a second one. */
  requestId: z.string().regex(/^[0-9a-f]{32}$/),
  /** Hidden from people. Only bots fill it in. */
  trap: z.string().max(0),
})
export type BookingInput = z.input<typeof bookingInput>

/** What the client may see about their own booking. */
export type BookingView = {
  reference: string
  serviceName: string
  priceKsh: number | null
  durationMin: number
  /** Null: General, whoever is free. */
  personName: string | null
  dateKey: string
  time: string
  clientName: string
  status: BookingStatus
  /** Still ahead, so it can be cancelled. */
  upcoming: boolean
}

export type BookingResult =
  | { ok: true; booking: BookingView; token: string }
  /**
   * "taken": pick another time. "refused": bots, limits and too many bookings all look the same, so nobody can use this
   * form to find out whether a phone number has bookings.
   */
  | { ok: false; reason: "taken" | "refused" | "invalid" }

/** The private link's token. Made from the request id with our secret, so a retry gets the same link back. */
function tokenFor(requestId: string): string {
  const secret = process.env.AUTH_SECRET
  if (!secret) throw new Error("AUTH_SECRET is not set.")
  return createHmac("sha256", secret).update(`booking:${requestId}`).digest("base64url")
}
const hashToken = (token: string) => createHash("sha256").update(token).digest("base64url")

// No 0/O, 1/I/L: clients read this out at the counter.
const REFERENCE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
export const newReference = () => `AK-${Array.from({ length: 5 }, () => REFERENCE_CHARS[randomInt(REFERENCE_CHARS.length)]).join("")}`

export async function createBooking(
  input: unknown,
  { address, db = defaultDb, now = new Date() }: { address: string; db?: DbOrTx; now?: Date }
): Promise<BookingResult> {
  const parsed = bookingInput.safeParse(input)
  if (!parsed.success) {
    return { ok: false, reason: parsed.error.issues.some((i) => i.path[0] === "trap") ? "refused" : "invalid" }
  }
  const data = parsed.data

  // Generous per address: on mobile data, many people in Nairobi share one.
  const allowed =
    (await takeAttempt(db, { scope: "booking", value: address, max: 30, windowMinutes: 60 })) &&
    (await takeAttempt(db, { scope: "booking-day", value: address, max: 60, windowMinutes: 24 * 60 })) &&
    (await takeAttempt(db, { scope: "booking-phone", value: data.phone, max: 10, windowMinutes: 60 }))
  if (!allowed) return { ok: false, reason: "refused" }

  const token = tokenFor(data.requestId)
  const startsAt = instantOf(data.dateKey, data.time)

  const save = db.transaction(async (tx) => {
    // One at a time per phone and per day (always in this order), so simultaneous bookings can't pass the checks together.
    const lock = (key: string) => tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key}, 0))`)
    await lock(`phone:${data.phone}`)
    await lock(`day:${data.dateKey}`)

    const already = await findByToken(tx, token, now)
    if (already) return { ok: true as const, booking: already, token }

    const [{ upcoming }] = await tx
      .select({ upcoming: count() })
      .from(booking)
      .where(and(eq(booking.clientPhone, data.phone), eq(booking.status, "booked"), gt(booking.startsAt, now)))
    if (upcoming >= MAX_UPCOMING_PER_PHONE) return { ok: false as const, reason: "refused" as const }

    const day = await dayFor(tx, data, now)
    if (!day) return { ok: false as const, reason: "invalid" as const }
    if (!day.free.includes(data.time)) return { ok: false as const, reason: "taken" as const }

    // A reference already in use is very rare: just try another.
    for (let tries = 0; tries < 5; tries++) {
      const [row] = await tx
        .insert(booking)
        .values({
          reference: newReference(),
          providerId: day.provider?.id ?? null,
          serviceId: day.service.id,
          serviceName: day.service.name,
          durationMin: day.service.durationMin,
          priceKsh: day.service.priceKsh,
          startsAt,
          endsAt: new Date(startsAt.getTime() + day.service.durationMin * 60_000),
          clientName: data.name,
          clientPhone: data.phone,
          note: data.note || null,
          cancelTokenHash: hashToken(token),
        })
        .onConflictDoNothing({ target: booking.reference })
        .returning({ id: booking.id })
      if (!row) continue
      await audit(tx, { action: "booking_create", target: { type: "booking", id: row.id } })
      const view = await findByToken(tx, token, now)
      return { ok: true as const, booking: view!, token }
    }
    throw new Error("No free booking reference")
  })
  try {
    return await save
  } catch (error) {
    // The database's own rule: this person was given someone at that time a moment ago.
    if (isSameTimeClash(error)) return { ok: false, reason: "taken" }
    throw error
  }
}

/** The database refused to give someone two clients at the very same time. */
export function isSameTimeClash(error: unknown): boolean {
  const cause = error instanceof Error ? error.cause : null
  return !!cause && typeof cause === "object" && "constraint" in cause && cause.constraint === "booking_provider_time_uq"
}

// ---------- The client's private link ----------

async function findByToken(db: DbOrTx, token: string, now: Date): Promise<BookingView | null> {
  const [row] = await db
    .select({
      reference: booking.reference,
      serviceName: booking.serviceName,
      priceKsh: booking.priceKsh,
      durationMin: booking.durationMin,
      personName: provider.displayName,
      startsAt: booking.startsAt,
      clientName: booking.clientName,
      status: booking.status,
    })
    .from(booking)
    .leftJoin(provider, eq(provider.id, booking.providerId))
    .where(eq(booking.cancelTokenHash, hashToken(token)))
    .limit(1)
  if (!row) return null
  const { startsAt, ...rest } = row
  return { ...rest, ...shopTimeOf(startsAt), upcoming: row.status === "booked" && startsAt > now }
}

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/

export async function getBookingByToken(token: string, { db = defaultDb, now = new Date() }: { db?: DbOrTx; now?: Date } = {}) {
  return TOKEN_RE.test(token) ? findByToken(db, token, now) : null
}

/** True when the booking is cancelled, by this call or an earlier one. */
export async function cancelByToken(token: unknown, { db = defaultDb, now = new Date() }: { db?: DbOrTx; now?: Date } = {}) {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return false
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(booking)
      .set({ status: "cancelled", updatedAt: sql`now()` })
      .where(and(eq(booking.cancelTokenHash, hashToken(token)), eq(booking.status, "booked"), gt(booking.startsAt, now)))
      .returning({ id: booking.id })
    if (row) await audit(tx, { action: "booking_cancel", target: { type: "booking", id: row.id }, details: { by: "client" } })
    return !!row || (await findByToken(tx, token, now))?.status === "cancelled"
  })
}
