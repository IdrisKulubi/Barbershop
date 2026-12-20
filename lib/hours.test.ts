import { describe, expect, it } from "vitest"

import { getOpenStatus, zonedNow, type Hours } from "@/lib/hours"

// Nairobi is UTC+3 all year (no DST). Build instants from Nairobi wall-clock times.
const nairobi = (iso: string) => new Date(`${iso}+03:00`)

const hours: Hours = {
  mon: { open: "08:00", close: "21:00" },
  tue: { open: "08:00", close: "21:00" },
  wed: { open: "08:00", close: "21:00" },
  thu: { open: "08:00", close: "21:00" },
  fri: { open: "08:00", close: "21:00" },
  sat: { open: "08:00", close: "22:00" },
  sun: null,
}

// 2026-12-21 is a Monday.
describe("zonedNow", () => {
  it("uses the shop timezone, not UTC", () => {
    // 23:30 UTC Sunday = 02:30 Monday in Nairobi
    expect(zonedNow(new Date("2026-12-20T23:30:00Z"), "Africa/Nairobi")).toEqual({ day: "mon", minutes: 150 })
  })
})

describe("getOpenStatus", () => {
  it("before opening", () => {
    expect(getOpenStatus(nairobi("2026-12-21T07:15:00"), hours)).toMatchObject({ open: false, label: "Opens today at 8am" })
  })
  it("at opening time exactly", () => {
    expect(getOpenStatus(nairobi("2026-12-21T08:00:00"), hours)).toMatchObject({ open: true, label: "Open now · until 9pm" })
  })
  it("during opening hours", () => {
    expect(getOpenStatus(nairobi("2026-12-21T13:00:00"), hours)).toMatchObject({ open: true, today: "mon" })
  })
  it("at closing time exactly is closed", () => {
    expect(getOpenStatus(nairobi("2026-12-21T21:00:00"), hours)).toMatchObject({ open: false, label: "Opens tomorrow at 8am" })
  })
  it("Saturday evening → closed Sunday → opens Monday", () => {
    expect(getOpenStatus(nairobi("2026-12-26T22:30:00"), hours)).toMatchObject({ open: false, label: "Opens Monday at 8am" })
  })
  it("on a closed day", () => {
    expect(getOpenStatus(nairobi("2026-12-27T12:00:00"), hours)).toMatchObject({ open: false, label: "Opens tomorrow at 8am", today: "sun" })
  })
  it("never open", () => {
    const closed = Object.fromEntries(Object.keys(hours).map((d) => [d, null])) as Hours
    expect(getOpenStatus(nairobi("2026-12-21T12:00:00"), closed).label).toBe("Closed")
  })
})
