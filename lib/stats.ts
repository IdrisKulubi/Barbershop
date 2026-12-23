// The numbers on the admin's dashboard. Pure: tested in stats.test.ts, and against direct database queries in
// db/admin.db.test.ts. Reading the rows is in lib/data/stats.ts.

import { addDays } from "@/lib/booking"
import type { BookingStatus } from "@/db/schema"

export const RANGES = { today: 1, "7d": 7, "30d": 30 } as const
export type Range = keyof typeof RANGES

/** Days in the range, ending today. */
export function daysOf(range: Range, today: string): string[] {
  return Array.from({ length: RANGES[range] }, (_, i) => addDays(today, i - RANGES[range] + 1))
}

export type StatRow = {
  dateKey: string
  time: string
  serviceName: string
  /** Null: General, nobody has it yet. */
  personName: string | null
  /** The client chose the person by name. */
  byName: boolean
  status: BookingStatus
  priceKsh: number | null
}
export type Bar = { label: string; value: number }

export type Stats = {
  /** Every booking in the range that wasn't cancelled. All the charts add up to this. */
  total: number
  done: number
  noShow: number
  cancelled: number
  /** Still booked: later today, or not marked. */
  open: number
  /** Of the clients who were marked. Null while nobody has been. */
  noShowRate: number | null
  byDay: Bar[]
  byHour: Bar[]
  byService: Bar[]
  byPerson: Bar[]
  byChoice: Bar[]
  /** Prices of the bookings marked done. `unpriced`: done ones made before their service had a price. */
  revenue: { ksh: number; unpriced: number }
}

const NOBODY = "Not taken yet"

function ranked(values: string[]): Bar[] {
  const counts = new Map<string, number>()
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1)
  return [...counts].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
}

export function summarise(rows: StatRow[], days: string[]): Stats {
  const kept = rows.filter((r) => r.status !== "cancelled")
  const withStatus = (s: BookingStatus) => rows.filter((r) => r.status === s)
  const done = withStatus("done")
  const noShow = withStatus("no_show").length
  const marked = done.length + noShow

  const hours = kept.map((r) => Number(r.time.slice(0, 2)))
  const first = Math.min(...hours)
  // Every hour between the first and the last, so quiet ones show as gaps.
  const span = hours.length ? Array.from({ length: Math.max(...hours) - first + 1 }, (_, i) => first + i) : []

  return {
    total: kept.length,
    done: done.length,
    noShow,
    cancelled: withStatus("cancelled").length,
    open: withStatus("booked").length,
    noShowRate: marked ? noShow / marked : null,
    byDay: days.map((label) => ({ label, value: kept.filter((r) => r.dateKey === label).length })),
    byHour: span.map((h) => ({ label: `${String(h).padStart(2, "0")}:00`, value: hours.filter((x) => x === h).length })),
    byService: ranked(kept.map((r) => r.serviceName)),
    byPerson: ranked(kept.map((r) => r.personName ?? NOBODY)),
    byChoice: ranked(kept.map((r) => (r.byName ? "Chose a person" : "Anyone available"))),
    revenue: {
      ksh: done.reduce((sum, r) => sum + (r.priceKsh ?? 0), 0),
      unpriced: done.filter((r) => r.priceKsh === null).length,
    },
  }
}

/** Round axis top and middle, in whole bookings: 7 → [0, 4, 8]. */
export function axisTicks(max: number): number[] {
  if (max <= 1) return [0, 1]
  for (let size = 1; ; size *= 10) {
    for (const step of [1, 2, 3, 4, 5, 6, 8]) {
      const top = step * size * 2
      if (top >= max) return [0, step * size, top]
    }
  }
}
