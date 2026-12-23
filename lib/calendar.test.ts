import { expect, it } from "vitest"

import { bookingCalendar } from "./calendar"

it("makes a calendar file with the right moment, escaped and folded", () => {
  const ics = bookingCalendar(
    { reference: "AK-7F3QK", serviceName: "Fade, line-up", personName: "Betty", durationMin: 45, dateKey: "2026-12-22", time: "15:30" },
    { shopName: "Alpha King", address: "Equity area, Kasarani", url: `https://example.com/booking/${"x".repeat(43)}`, now: new Date("2026-12-21T08:00:00Z") }
  )
  expect(ics).toContain("DTSTART:20261222T123000Z\r\nDTEND:20261222T131500Z")
  expect(ics).toContain("SUMMARY:Fade\\, line-up at Alpha King")
  expect(ics.split("\r\n").every((l) => l.length <= 75)).toBe(true)
  expect(ics.replace(/\r\n /g, "")).toContain("With Betty. Reference AK-7F3QK.\\nSee or cancel: https://example.com/booking/x")
})
