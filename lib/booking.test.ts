import { describe, expect, it } from "vitest"

import {
  addDays,
  buildBookingMessage,
  dayOfKey,
  formatDateKey,
  isBookableDay,
  normalizeKenyanPhone,
  shopToday,
  slotsFor,
  whatsappLink,
} from "@/lib/booking"
import type { Hours } from "@/lib/hours"

const TZ = "Africa/Nairobi"
const hours: Hours = {
  mon: { open: "08:00", close: "21:00" },
  tue: { open: "08:00", close: "21:00" },
  wed: { open: "08:00", close: "21:00" },
  thu: { open: "08:00", close: "21:00" },
  fri: { open: "08:00", close: "22:00" },
  sat: { open: "08:00", close: "22:00" },
  sun: null,
}
// Monday 21 Dec 2026, 14:10 in Nairobi (UTC+3).
const now = new Date("2026-12-21T11:10:00Z")

describe("dates", () => {
  it("uses the shop's calendar day, not the visitor's", () => {
    // 22:30 UTC on the 21st is already the 22nd in Nairobi.
    expect(shopToday(new Date("2026-12-21T22:30:00Z"), TZ)).toBe("2026-12-22")
    expect(shopToday(now, TZ)).toBe("2026-12-21")
  })
  it("knows weekdays and month/year rollover", () => {
    expect(dayOfKey("2026-12-21")).toBe("mon")
    expect(dayOfKey("2026-12-27")).toBe("sun")
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02")
    expect(formatDateKey("2026-12-22")).toMatch(/Tuesday.*22.*December/)
  })
  it("allows today to +30 days, open days only", () => {
    const o = { hours, now, timeZone: TZ }
    expect(isBookableDay("2026-12-20", o)).toBe(false) // past
    expect(isBookableDay("2026-12-21", o)).toBe(true)
    expect(isBookableDay("2026-12-27", o)).toBe(false) // Sunday closed
    expect(isBookableDay(addDays("2026-12-21", 30), o)).toBe(true)
    expect(isBookableDay(addDays("2026-12-21", 31), o)).toBe(false)
  })
})

describe("slots", () => {
  const base = { hours, now, timeZone: TZ }
  it("runs from opening until the service still fits", () => {
    const s = slotsFor("2026-12-22", { ...base, durationMin: 45 })
    expect(s[0]).toEqual({ time: "08:00", disabled: false })
    expect(s.at(-1)?.time).toBe("20:00") // 20:00 + 45 ≤ 21:00, 20:30 + 45 > 21:00
    expect(s.every((x) => !x.disabled)).toBe(true)
  })
  it("disables past slots today (with 30 min lead)", () => {
    const s = slotsFor("2026-12-21", { ...base, durationMin: 30 })
    expect(s.find((x) => x.time === "14:30")?.disabled).toBe(true) // 14:10 + 30 = 14:40
    expect(s.find((x) => x.time === "15:00")?.disabled).toBe(false)
  })
  it("has no slots on closed or out-of-window days", () => {
    expect(slotsFor("2026-12-27", { ...base, durationMin: 30 })).toEqual([])
    expect(slotsFor("2026-12-20", { ...base, durationMin: 30 })).toEqual([])
  })
})

describe("phone", () => {
  it.each([
    ["0712345678", "+254712345678"],
    ["0712 345 678", "+254712345678"],
    ["0112-345-678", "+254112345678"],
    ["+254712345678", "+254712345678"],
    ["+254 112 345 678", "+254112345678"],
    ["254712345678", "+254712345678"],
  ])("accepts %s", (input, out) => expect(normalizeKenyanPhone(input)).toBe(out))

  it.each(["", "071234567", "07123456789", "0212345678", "+255712345678", "hello"])("rejects %s", (input) =>
    expect(normalizeKenyanPhone(input)).toBeNull()
  )
})

describe("message", () => {
  const draft = {
    service: { name: "Skin fade", priceKsh: 1500, durationMin: 45 },
    dateKey: "2026-12-22",
    time: "15:30",
    name: "  Brian ",
    phone: "+254712345678",
  }
  it("includes every detail, plain spaces", () => {
    const m = buildBookingMessage(draft)
    expect(m).toContain("Service: Skin fade (KSh 1,500, 45 min)")
    expect(m).toContain("When: Tuesday 22 December, 3:30pm")
    expect(m).toContain("Name: Brian\n")
    expect(m).toContain("Phone: +254712345678")
    expect(m).not.toContain("With:")
    expect(m).not.toMatch(/\u00A0/)
  })
  it("asks for the price when the shop has not set one", () => {
    const m = buildBookingMessage({ ...draft, service: { name: "Massage", durationMin: 60 } })
    expect(m).toContain("Service: Massage (please confirm the price)")
    expect(m).not.toMatch(/KSh|undefined/)
  })
  it("adds the barber when chosen", () => {
    expect(buildBookingMessage({ ...draft, barber: { name: "Kevin O." } })).toContain("With: Kevin O.")
  })
  it("encodes into a wa.me link", () => {
    const url = whatsappLink("254700000000", "Hi & bye\nok")
    expect(url).toBe("https://wa.me/254700000000?text=Hi%20%26%20bye%0Aok")
  })
})
