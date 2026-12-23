import "server-only"

import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, isNull, lt, or, sql, type SQL } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import { z } from "zod"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { appUser, booking, provider, service, type BookingStatus } from "@/db/schema"
import { audit } from "@/lib/audit"
import { STATUS_FILTERS, WHENS } from "@/lib/booking-filters"
import { addDays, instantOf, normalizeKenyanPhone, shopTimeOf } from "@/lib/booking"
import { isSameTimeClash, newReference } from "@/lib/bookings"

// The admin's booking rules (BOOKING-PLAN.md §2). Call requireRole("admin") before any of these.
// The admin runs the shop, so opening hours and how many people are free are not enforced here. Only the one hard rule
// is: nobody gets two clients at the very same time.

type Options = { db?: DbOrTx; now?: Date }

const PAGE_SIZE = 30
/** How far ahead the admin can book. */
const MAX_DAYS_AHEAD = 180

// ---------- Finding ----------

export const bookingFilters = z.object({
  /** Name, phone or reference. */
  q: z.string().max(80).default(""),
  when: z.enum(WHENS).default("upcoming"),
  /** A provider's id, "general" for ones nobody has, or "all". */
  person: z.union([z.uuid(), z.literal("general"), z.literal("all")]).default("all"),
  status: z.enum(STATUS_FILTERS).default("all"),
  page: z.number().int().min(0).max(1000).default(0),
})
export type BookingFilters = z.input<typeof bookingFilters>

export type AdminBooking = {
  id: string
  reference: string
  dateKey: string
  time: string
  serviceName: string
  clientName: string
  /** Empty once their details are removed. */
  phone: string | null
  personId: string | null
  personName: string | null
  status: BookingStatus
  started: boolean
}

const listColumns = {
  id: booking.id,
  reference: booking.reference,
  startsAt: booking.startsAt,
  serviceName: booking.serviceName,
  clientName: booking.clientName,
  phone: booking.clientPhone,
  personId: booking.providerId,
  personName: provider.displayName,
  status: booking.status,
}

const withTime = <T extends { startsAt: Date }>({ startsAt, ...rest }: T, now: Date) => ({
  ...rest,
  ...shopTimeOf(startsAt),
  started: startsAt <= now,
})

/** The start of today and of tomorrow, in the shop. */
function todayBounds(now: Date) {
  const today = shopTimeOf(now).dateKey
  return { today, start: instantOf(today, "00:00"), end: instantOf(addDays(today, 1), "00:00") }
}

/** Letters like % and _ mean themselves in a search, not "anything". */
const contains = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`

function matches(q: string): SQL | undefined {
  const text = q.trim()
  if (!text) return undefined
  const digits = text.replace(/\D/g, "").replace(/^(0|254)/, "")
  return or(
    ilike(booking.clientName, contains(text)),
    ilike(booking.reference, contains(text)),
    // "0712 345" finds +254712345678.
    digits.length >= 3 && !/[a-z]/i.test(text) ? ilike(booking.clientPhone, contains(digits)) : undefined
  )
}

export async function findBookings(input: BookingFilters, { db = defaultDb, now = new Date() }: Options = {}) {
  const f = bookingFilters.parse(input)
  const { today, start, end } = todayBounds(now)
  const when = {
    today: and(gte(booking.startsAt, start), lt(booking.startsAt, end)),
    upcoming: gte(booking.startsAt, start),
    unmarked: and(eq(booking.status, "booked"), lt(booking.startsAt, start)),
    past: lt(booking.startsAt, start),
    all: undefined,
  }[f.when]
  const where = and(
    when,
    f.person === "all" ? undefined : f.person === "general" ? isNull(booking.providerId) : eq(booking.providerId, f.person),
    f.status === "all" ? undefined : eq(booking.status, f.status),
    matches(f.q)
  )
  const newestFirst = f.when === "past" || f.when === "all"
  const [rows, [{ total }]] = await Promise.all([
    db
      .select(listColumns)
      .from(booking)
      .leftJoin(provider, eq(provider.id, booking.providerId))
      .where(where)
      .orderBy(newestFirst ? desc(booking.startsAt) : asc(booking.startsAt), asc(booking.id))
      .limit(PAGE_SIZE)
      .offset(f.page * PAGE_SIZE),
    db.select({ total: count() }).from(booking).where(where),
  ])
  return { today, total, bookings: rows.map((r): AdminBooking => withTime(r, now)), more: (f.page + 1) * PAGE_SIZE < total }
}
export type FoundBookings = Awaited<ReturnType<typeof findBookings>>

const changedBy = alias(appUser, "changed_by")
const addedBy = alias(appUser, "added_by")

export async function getAdminBooking(id: string, { db = defaultDb, now = new Date() }: Options = {}) {
  if (!z.uuid().safeParse(id).success) return null
  const [row] = await db
    .select({
      ...listColumns,
      note: booking.note,
      priceKsh: booking.priceKsh,
      takenAt: booking.takenAt,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      changedBy: changedBy.fullName,
      addedBy: addedBy.fullName,
    })
    .from(booking)
    .leftJoin(provider, eq(provider.id, booking.providerId))
    .leftJoin(changedBy, eq(changedBy.id, booking.updatedById))
    .leftJoin(addedBy, eq(addedBy.id, booking.createdById))
    .where(eq(booking.id, id))
  return row ? { ...withTime(row, now), canMark: row.startsAt < todayBounds(now).end } : null
}
export type AdminBookingDetail = NonNullable<Awaited<ReturnType<typeof getAdminBooking>>>

/** Who a booking can be given to: everyone who isn't switched off, also people not shown on the site. */
export const notSwitchedOff = or(isNull(appUser.id), eq(appUser.isActive, true))

export async function listAssignable({ db = defaultDb }: Options = {}) {
  return db
    .select({ id: provider.id, name: provider.displayName })
    .from(provider)
    .leftJoin(appUser, eq(appUser.id, provider.userId))
    .where(notSwitchedOff)
    .orderBy(asc(provider.sortOrder), asc(provider.displayName))
}

// ---------- Changing ----------

export type BookingErrors = Partial<Record<"service" | "person" | "date" | "time" | "name" | "phone" | "note" | "form", string>>
export type SaveResult = { ok: true; id: string } | { ok: false; errors: BookingErrors }

const whenAndWho = {
  /** A provider's id, or "general". */
  person: z.union([z.uuid(), z.literal("general")], "Choose who."),
  date: z.iso.date("Choose a day."),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time."),
}
const changeInput = z.object(whenAndWho)
const addInput = z.object({
  ...whenAndWho,
  service: z.string().min(1, "Choose a service.").max(60),
  name: z
    .string()
    .transform((s) => s.replace(/[\p{C}\s]+/gu, " ").trim())
    .pipe(z.string().min(2, "Enter the client's name.").max(80, "That name is too long.")),
  phone: z.string().transform((s, ctx) => {
    const phone = normalizeKenyanPhone(s)
    if (!phone) ctx.addIssue({ code: "custom", message: "Enter a Kenyan mobile number, like 0712 345 678." })
    return phone ?? ""
  }),
  note: z
    .string()
    .transform((s) => s.trim())
    .pipe(z.string().max(200, "Keep the note under 200 characters.")),
})

function errorsOf(error: z.ZodError): BookingErrors {
  const out: BookingErrors = {}
  for (const issue of error.issues) out[(issue.path[0] as keyof BookingErrors) ?? "form"] ??= issue.message
  return out
}

function dateError(date: string, now: Date): string | undefined {
  const { today } = todayBounds(now)
  if (date < today) return "That day has passed."
  if (date > addDays(today, MAX_DAYS_AHEAD)) return "That's too far ahead."
}

const CLASH: BookingErrors = { time: "They already have a client at exactly that time. Pick another time or person." }

async function canBeGivenTo(db: DbOrTx, providerId: string) {
  const [row] = await db
    .select({ id: provider.id })
    .from(provider)
    .leftJoin(appUser, eq(appUser.id, provider.userId))
    .where(and(eq(provider.id, providerId), notSwitchedOff))
  return !!row
}

/** For clients who call or walk in. */
export async function addBooking(adminId: string, input: unknown, { db = defaultDb, now = new Date() }: Options = {}): Promise<SaveResult> {
  const parsed = addInput.safeParse(input)
  if (!parsed.success) return { ok: false, errors: errorsOf(parsed.error) }
  const data = parsed.data
  const date = dateError(data.date, now)
  if (date) return { ok: false, errors: { date } }

  const providerId = data.person === "general" ? null : data.person
  const [chosen] = await db.select().from(service).where(and(eq(service.id, data.service), eq(service.isActive, true)))
  if (!chosen) return { ok: false, errors: { service: "Choose a service." } }
  if (providerId && !(await canBeGivenTo(db, providerId))) return { ok: false, errors: { person: "They're switched off. Choose someone else." } }

  const startsAt = instantOf(data.date, data.time)
  try {
    return await db.transaction(async (tx) => {
      for (let tries = 0; tries < 5; tries++) {
        const [row] = await tx
          .insert(booking)
          .values({
            reference: newReference(),
            providerId,
            serviceId: chosen.id,
            serviceName: chosen.name,
            durationMin: chosen.durationMin,
            priceKsh: chosen.priceKsh,
            startsAt,
            endsAt: new Date(startsAt.getTime() + chosen.durationMin * 60_000),
            clientName: data.name,
            clientPhone: data.phone,
            note: data.note || null,
            createdById: adminId,
          })
          .onConflictDoNothing({ target: booking.reference })
          .returning({ id: booking.id })
        if (!row) continue
        await audit(tx, { userId: adminId, action: "booking_create", target: { type: "booking", id: row.id } })
        return { ok: true as const, id: row.id }
      }
      throw new Error("No free booking reference")
    })
  } catch (error) {
    if (isSameTimeClash(error)) return { ok: false, errors: CLASH }
    throw error
  }
}

/** Another person, day or time. Only while it's still booked. */
export async function changeBooking(
  adminId: string,
  id: string,
  input: unknown,
  { db = defaultDb, now = new Date() }: Options = {}
): Promise<SaveResult> {
  const parsed = changeInput.safeParse(input)
  if (!parsed.success) return { ok: false, errors: errorsOf(parsed.error) }
  const data = parsed.data
  const providerId = data.person === "general" ? null : data.person
  const startsAt = instantOf(data.date, data.time)

  try {
    return await db.transaction(async (tx): Promise<SaveResult> => {
      const [before] = await tx.select().from(booking).where(eq(booking.id, id)).for("update")
      if (before?.status !== "booked") return { ok: false, errors: { form: "This booking has changed. Load the page again." } }

      // Leaving an old day as it is must stay possible, e.g. to hand over a booking nobody marked.
      const moved = before.startsAt.getTime() !== startsAt.getTime()
      const date = moved && dateError(data.date, now)
      if (date) return { ok: false, errors: { date } }
      const handedOver = before.providerId !== providerId
      if (handedOver && providerId && !(await canBeGivenTo(tx, providerId))) {
        return { ok: false, errors: { person: "They're switched off. Choose someone else." } }
      }
      if (!moved && !handedOver) return { ok: true, id }

      // Still "from General" when it was General until now, or already taken from there.
      const fromGeneral = before.providerId === null ? now : before.takenAt
      await tx
        .update(booking)
        .set({
          providerId,
          takenAt: providerId ? fromGeneral : null,
          startsAt,
          endsAt: new Date(startsAt.getTime() + before.durationMin * 60_000),
          updatedById: adminId,
          updatedAt: sql`now()`,
        })
        .where(eq(booking.id, id))
      await audit(tx, { userId: adminId, action: "booking_change", target: { type: "booking", id }, details: { moved, handedOver } })
      return { ok: true, id }
    })
  } catch (error) {
    if (isSameTimeClash(error)) return { ok: false, errors: CLASH }
    throw error
  }
}

const statusActions = { booked: "booking_reopen", done: "booking_done", no_show: "booking_no_show", cancelled: "booking_cancel" }

/** Done, No-show, Cancelled, or back to booked. */
export async function setBookingStatus(
  adminId: string,
  id: string,
  status: BookingStatus,
  { db = defaultDb, now = new Date() }: Options = {}
): Promise<SaveResult> {
  const from: BookingStatus[] = status === "booked" ? ["done", "no_show", "cancelled"] : ["booked"]
  try {
    return await db.transaction(async (tx): Promise<SaveResult> => {
      const [row] = await tx
        .update(booking)
        .set({ status, updatedById: adminId, updatedAt: sql`now()` })
        .where(
          and(
            eq(booking.id, id),
            inArray(booking.status, from),
            // Same as for providers: done from that day on, no-show once the time has come.
            status === "done" ? lt(booking.startsAt, todayBounds(now).end) : undefined,
            status === "no_show" ? lt(booking.startsAt, now) : undefined,
            // Not once the client's details are removed: there is nobody left to serve.
            status === "booked" ? isNotNull(booking.clientPhone) : undefined
          )
        )
        .returning({ id: booking.id })
      if (!row) return { ok: false, errors: { form: "This booking has changed. Load the page again." } }
      await audit(tx, { userId: adminId, action: statusActions[status], target: { type: "booking", id }, details: { by: "admin" } })
      return { ok: true, id }
    })
  } catch (error) {
    if (isSameTimeClash(error)) return { ok: false, errors: { form: "They have another client at that time now. Add a new booking instead." } }
    throw error
  }
}

/** For someone who's off sick or switched off: everything still ahead becomes General, so the others can take it. */
export async function moveUpcomingToGeneral(adminId: string, providerId: string, { db = defaultDb, now = new Date() }: Options = {}) {
  return db.transaction(async (tx) => {
    const rows = await tx
      .update(booking)
      .set({ providerId: null, takenAt: null, updatedById: adminId, updatedAt: sql`now()` })
      .where(and(eq(booking.providerId, providerId), eq(booking.status, "booked"), gte(booking.startsAt, todayBounds(now).start)))
      .returning({ id: booking.id })
    if (rows.length) {
      await audit(tx, {
        userId: adminId,
        action: "bookings_to_general",
        target: { type: "provider", id: providerId },
        details: { count: rows.length },
      })
    }
    return rows.length
  })
}

/** The clients still to come today, soonest first. */
export async function listNext({ db = defaultDb, now = new Date() }: Options = {}) {
  const rows = await db
    .select(listColumns)
    .from(booking)
    .leftJoin(provider, eq(provider.id, booking.providerId))
    .where(and(eq(booking.status, "booked"), gte(booking.startsAt, now), lt(booking.startsAt, todayBounds(now).end)))
    .orderBy(asc(booking.startsAt), asc(booking.id))
    .limit(5)
  return rows.map((r): AdminBooking => withTime(r, now))
}

export async function countUpcoming(providerId: string, { db = defaultDb, now = new Date() }: Options = {}) {
  const [row] = await db
    .select({ n: count() })
    .from(booking)
    .where(and(eq(booking.providerId, providerId), eq(booking.status, "booked"), gte(booking.startsAt, todayBounds(now).start)))
  return row.n
}

/** What needs the admin: earlier bookings nobody marked, and ones held by someone who's switched off. */
export async function countProblems({ db = defaultDb, now = new Date() }: Options = {}) {
  const { start } = todayBounds(now)
  const [row] = await db
    .select({
      unmarked: sql<number>`count(*) filter (where ${booking.startsAt} < ${start})`.mapWith(Number),
      stranded: sql<number>`count(*) filter (where ${booking.startsAt} >= ${start} and ${appUser.isActive} = false)`.mapWith(Number),
    })
    .from(booking)
    .leftJoin(provider, eq(provider.id, booking.providerId))
    .leftJoin(appUser, eq(appUser.id, provider.userId))
    .where(and(eq(booking.status, "booked"), or(lt(booking.startsAt, start), isNotNull(booking.providerId))))
  return row
}
