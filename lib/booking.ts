// Booking days, times and messages. Saving lives in lib/bookings.ts, free times in lib/availability.ts.
// Pure functions only, so they are tested in booking.test.ts. All dates are the SHOP's calendar dates
// ("YYYY-MM-DD" keys in Africa/Nairobi), independent of the visitor's clock zone.

import { formatTime } from "@/lib/format"
import { DAYS, zonedNow, type Day, type Hours } from "@/lib/hours"

export const SLOT_MINUTES = 30
export const BOOKING_WINDOW_DAYS = 30

// ---------- Dates ----------

/** Today's date key in the shop's timezone, e.g. "2026-12-21". */
export function shopToday(now: Date, timeZone: string): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now)
}

/** "2026-12-21" → a Date at local midnight (for the Calendar, which works in local dates). */
export function keyToLocalDate(key: string): Date {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** Local Date (from the Calendar) → "YYYY-MM-DD". */
export function localDateToKey(date: Date): string {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
}

/** Weekday of a date key (calendar arithmetic in UTC, so it never depends on a timezone). */
export function dayOfKey(key: string): Day {
  const [y, m, d] = key.split("-").map(Number)
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sunday
  return DAYS[(js + 6) % 7]
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

/** "Tuesday 22 December" */
export function formatDateKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number)
  const parts = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .formatToParts(new Date(Date.UTC(y, m - 1, d)))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ""
  return `${get("weekday")} ${get("day")} ${get("month")}`
}

/** A shop date and time → the exact moment. Nairobi is UTC+3 all year (no daylight saving). */
export function instantOf(key: string, time: string): Date {
  return new Date(`${key}T${time}:00+03:00`)
}

/** The reverse: a moment → the shop's date and time. */
export function shopTimeOf(at: Date): { dateKey: string; time: string } {
  const tz = "Africa/Nairobi"
  return { dateKey: shopToday(at, tz), time: toHHMM(zonedNow(at, tz).minutes) }
}

// ---------- Slots ----------

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number)
  return h * 60 + (m ?? 0)
}
const toHHMM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`

export type Slot = { time: string; disabled: boolean }

/**
 * 30-minute start times on `key`, from opening until the service still fits before closing.
 * On the shop's today, slots that have started (or start within `leadMinutes`) are disabled.
 * Closed days and days outside the booking window return [].
 */
export function slotsFor(
  key: string,
  opts: { hours: Hours; now: Date; timeZone: string; durationMin: number; leadMinutes?: number }
): Slot[] {
  const { hours, now, timeZone, durationMin, leadMinutes = 30 } = opts
  if (!isBookableDay(key, { hours, now, timeZone })) return []
  const h = hours[dayOfKey(key)]
  if (!h) return []

  const open = toMinutes(h.open)
  const lastStart = toMinutes(h.close) - durationMin
  const isToday = key === shopToday(now, timeZone)
  const cutoff = isToday ? zonedNow(now, timeZone).minutes + leadMinutes : -1

  const slots: Slot[] = []
  for (let t = open; t <= lastStart; t += SLOT_MINUTES) {
    slots.push({ time: toHHMM(t), disabled: t < cutoff })
  }
  return slots
}

/** Open, not in the past, within the booking window. (A day can still have no free slots: see slotsFor.) */
export function isBookableDay(key: string, opts: { hours: Hours; now: Date; timeZone: string }): boolean {
  const today = shopToday(opts.now, opts.timeZone)
  if (key < today || key > addDays(today, BOOKING_WINDOW_DAYS)) return false
  return opts.hours[dayOfKey(key)] !== null
}

// ---------- Phone ----------

/**
 * Kenyan mobile numbers in the usual written forms: 07XX…, 01XX…, +2547…, +2541…, 2547…, with spaces/dashes.
 * Returns E.164 ("+254712345678") or null.
 */
export function normalizeKenyanPhone(input: string): string | null {
  const s = input.replace(/[\s\-().]/g, "")
  let local: string | null = null
  if (/^0[17]\d{8}$/.test(s)) local = s.slice(1)
  else if (/^\+254[17]\d{8}$/.test(s)) local = s.slice(4)
  else if (/^254[17]\d{8}$/.test(s)) local = s.slice(3)
  return local ? `+254${local}` : null
}

// ---------- Message ----------

export type BookingSummary = {
  reference: string
  serviceName: string
  personName: string | null
  dateKey: string
  time: string
  clientName: string
}

/** For clients who want to tell the shop something about a booking they've made. */
export function buildBookingMessage(b: BookingSummary): string {
  return [
    `Hi! I've booked on your website (${b.reference}).`,
    "",
    `Service: ${b.serviceName}`,
    ...(b.personName ? [`With: ${b.personName}`] : []),
    `When: ${formatDateKey(b.dateKey)}, ${formatTime(b.time)}`,
    `Name: ${b.clientName}`,
  ].join("\n")
}

/** wa.me link with the message prefilled. `waNumber` is digits only, e.g. "254712345678". */
export function whatsappLink(waNumber: string, message: string): string {
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`
}
