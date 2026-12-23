import { describe, expect, it } from "vitest"

import { axisTicks, daysOf, summarise, type StatRow } from "@/lib/stats"

const row = (extra: Partial<StatRow> = {}): StatRow => ({
  dateKey: "2026-12-20",
  time: "10:00",
  serviceName: "Haircut",
  personName: "Ann",
  byName: true,
  status: "booked",
  priceKsh: null,
  ...extra,
})

describe("daysOf", () => {
  it("ends today and crosses months", () => {
    expect(daysOf("today", "2026-12-23")).toEqual(["2026-12-23"])
    const month = daysOf("30d", "2027-01-05")
    expect(month).toHaveLength(30)
    expect([month[0], month.at(-1)]).toEqual(["2026-12-07", "2027-01-05"])
  })
})

describe("summarise", () => {
  it("is all zeros, not NaN, without bookings", () => {
    const s = summarise([], ["2026-12-20"])
    expect(s).toMatchObject({ total: 0, noShowRate: null, byHour: [], byService: [], revenue: { ksh: 0, unpriced: 0 } })
    expect(s.byDay).toEqual([{ label: "2026-12-20", value: 0 }])
  })

  it("leaves cancelled ones out of every chart, and every chart adds up to the total", () => {
    const s = summarise(
      [
        row({ status: "done", priceKsh: 500 }),
        row({ status: "done", time: "13:30" }),
        row({ status: "no_show", serviceName: "Shave", personName: "Ben", byName: false }),
        row({ personName: null, byName: false }),
        row({ status: "cancelled", time: "20:00", serviceName: "Facial", priceKsh: 900 }),
      ],
      ["2026-12-19", "2026-12-20"]
    )
    expect(s).toMatchObject({ total: 4, done: 2, noShow: 1, open: 1, cancelled: 1, revenue: { ksh: 500, unpriced: 1 } })
    expect(s.noShowRate).toBeCloseTo(1 / 3)
    for (const bars of [s.byDay, s.byHour, s.byService, s.byPerson, s.byChoice]) {
      expect(bars.reduce((n, b) => n + b.value, 0)).toBe(4)
    }
    expect(s.byHour).toEqual([
      { label: "10:00", value: 3 },
      { label: "11:00", value: 0 },
      { label: "12:00", value: 0 },
      { label: "13:00", value: 1 },
    ])
    expect(s.byPerson.map((b) => b.label)).toEqual(["Ann", "Ben", "Not taken yet"])
  })
})

describe("axisTicks", () => {
  it("covers the highest bar with whole, even steps", () => {
    for (let max = 0; max <= 1200; max++) {
      const ticks = axisTicks(max)
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max)
      expect(ticks.every(Number.isInteger)).toBe(true)
      if (ticks.length === 3) expect(ticks[2]).toBe(ticks[1] * 2)
    }
    expect(axisTicks(7)).toEqual([0, 4, 8])
    expect(axisTicks(11)).toEqual([0, 6, 12])
    expect(axisTicks(1)).toEqual([0, 1])
  })
})
