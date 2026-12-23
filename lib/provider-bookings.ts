import "server-only"

import { and, asc, eq, gte, isNotNull, isNull, lt, lte, or, sql, type SQL } from "drizzle-orm"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { booking, provider, type BookingStatus } from "@/db/schema"
import { audit } from "@/lib/audit"
import { addDays, instantOf, shopTimeOf } from "@/lib/booking"
import { isSameTimeClash } from "@/lib/bookings"

// What a provider sees and may do (BOOKING-PLAN.md §2). `Me` always comes from the login, never from the browser, and
// every query is limited to it: someone else's booking behaves exactly like one that doesn't exist.

export type Me = { userId: string; providerId: string }
type Options = { db?: DbOrTx; now?: Date }

/** Bookings nobody marked stay on the list this long, so they still get a Done or No-show. */
const UNMARKED_DAYS = 14

export type ProviderBooking = {
  id: string
  reference: string
  dateKey: string
  time: string
  serviceName: string
  clientName: string
  note: string | null
  status: BookingStatus
  /** Null in General: the number shows once someone takes the booking. */
  phone: string | null
  /** Came from General, so it can be given back. */
  taken: boolean
  /** Its time has come. */
  started: boolean
}
export type ProviderBookings = { today: string; general: ProviderBooking[]; personal: ProviderBooking[] }

function dayBounds(now: Date) {
  const today = shopTimeOf(now).dateKey
  return { today, start: instantOf(today, "00:00"), end: instantOf(addDays(today, 1), "00:00") }
}

export async function listProviderBookings(me: Me, { db = defaultDb, now = new Date() }: Options = {}): Promise<ProviderBookings> {
  const { today, start, end } = dayBounds(now)
  const isGeneral = and(isNull(booking.providerId), eq(booking.status, "booked"), gte(booking.startsAt, start))
  const isMine = and(
    eq(booking.providerId, me.providerId),
    or(
      // Still to do: from now on, and earlier ones nobody marked.
      and(eq(booking.status, "booked"), gte(booking.startsAt, instantOf(addDays(today, -UNMARKED_DAYS), "00:00"))),
      // Today's finished and cancelled ones.
      and(gte(booking.startsAt, start), lt(booking.startsAt, end))
    )
  )
  const rows = await db
    .select({
      id: booking.id,
      reference: booking.reference,
      startsAt: booking.startsAt,
      serviceName: booking.serviceName,
      clientName: booking.clientName,
      note: booking.note,
      status: booking.status,
      // Left out by the database itself for General ones.
      phone: sql<string | null>`case when ${booking.providerId} is not null then ${booking.clientPhone} end`,
      isGeneral: sql<boolean>`${booking.providerId} is null`,
      takenAt: booking.takenAt,
    })
    .from(booking)
    .where(or(isGeneral, isMine))
    .orderBy(asc(booking.startsAt), asc(booking.createdAt))
    .limit(500)

  const list = (general: boolean) =>
    rows
      .filter((r) => r.isGeneral === general)
      .map((r) => ({
        id: r.id,
        reference: r.reference,
        ...shopTimeOf(r.startsAt),
        serviceName: r.serviceName,
        clientName: r.clientName,
        note: r.note,
        status: r.status,
        phone: r.phone,
        taken: r.takenAt !== null,
        started: r.startsAt <= now,
      }))
  return { today, general: list(true), personal: list(false) }
}

// ---------- Changes ----------

export type ProviderAction = "take" | "give_back" | "done" | "no_show" | "reopen"
export type ProviderResult =
  | { ok: true }
  /** "taken": someone else was first. "busy": they already have a client at that exact time. "changed": no longer possible. */
  | { ok: false; reason: "taken"; by: string }
  | { ok: false; reason: "busy" | "changed" }

type Change = { when: SQL | undefined; set: Partial<typeof booking.$inferInsert> }

/** Each change is one UPDATE that only matches while it's still allowed, so two taps at once can't both win. */
function changeFor(action: ProviderAction, me: Me, now: Date): Change {
  const { today, start, end } = dayBounds(now)
  const mine = eq(booking.providerId, me.providerId)
  const booked = eq(booking.status, "booked")
  switch (action) {
    case "take":
      return {
        when: and(isNull(booking.providerId), booked, gte(booking.startsAt, start)),
        set: { providerId: me.providerId, takenAt: now },
      }
    case "give_back":
      return {
        when: and(mine, booked, isNotNull(booking.takenAt), gte(booking.startsAt, start)),
        set: { providerId: null, takenAt: null },
      }
    case "done":
      // Any time that day: clients come early.
      return { when: and(mine, booked, lt(booking.startsAt, end)), set: { status: "done" } }
    case "no_show":
      return { when: and(mine, booked, lte(booking.startsAt, now)), set: { status: "no_show" } }
    case "reopen":
      return {
        when: and(
          mine,
          or(eq(booking.status, "done"), eq(booking.status, "no_show")),
          isNotNull(booking.clientPhone),
          gte(booking.startsAt, instantOf(addDays(today, -UNMARKED_DAYS), "00:00"))
        ),
        set: { status: "booked" },
      }
  }
}

export async function changeProviderBooking(
  me: Me,
  bookingId: string,
  action: ProviderAction,
  { db = defaultDb, now = new Date() }: Options = {}
): Promise<ProviderResult> {
  const { when, set } = changeFor(action, me, now)
  try {
    const changed = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(booking)
        .set({ ...set, updatedById: me.userId, updatedAt: sql`now()` })
        .where(and(eq(booking.id, bookingId), when))
        .returning({ id: booking.id })
      if (row) await audit(tx, { userId: me.userId, action: `booking_${action}`, target: { type: "booking", id: row.id } })
      return !!row
    })
    if (changed) return { ok: true }
  } catch (error) {
    if (isSameTimeClash(error)) return { ok: false, reason: "busy" }
    throw error
  }

  if (action === "take") {
    // Say who was first, but only for bookings that really came from General.
    const [current] = await db
      .select({ providerId: booking.providerId, name: provider.displayName })
      .from(booking)
      .innerJoin(provider, eq(provider.id, booking.providerId))
      .where(and(eq(booking.id, bookingId), eq(booking.status, "booked"), isNotNull(booking.takenAt)))
    // Already theirs: a second tap, or a retry after a bad connection.
    if (current?.providerId === me.providerId) return { ok: true }
    if (current) return { ok: false, reason: "taken", by: current.name }
  }
  return { ok: false, reason: "changed" }
}
