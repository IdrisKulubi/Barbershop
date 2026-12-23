import { describe, expect, it } from "vitest"

import type { ProviderBooking } from "./provider-bookings"
import { applyChange, groupByDay, openCount } from "./provider-view"

const b = (id: string, extra: Partial<ProviderBooking> = {}): ProviderBooking => ({
  id,
  reference: id,
  dateKey: "2026-12-23",
  time: "10:00",
  serviceName: "Haircut",
  clientName: "Brian",
  note: null,
  status: "booked",
  phone: "+254712345678",
  taken: false,
  started: false,
  ...extra,
})

it("groups by day: today first, finished last", () => {
  const groups = groupByDay(
    [
      b("done", { time: "09:00", status: "done" }),
      b("friday", { dateKey: "2026-12-25" }),
      b("late", { time: "15:00" }),
      b("tomorrow", { dateKey: "2026-12-24" }),
      b("old", { dateKey: "2026-12-20" }),
      b("next"),
    ],
    "2026-12-23"
  )
  expect(groups.map((g) => [g.title, g.bookings.map((x) => x.id)])).toEqual([
    ["Today", ["next", "late", "done"]],
    ["Not marked yet", ["old"]],
    ["Tomorrow", ["tomorrow"]],
    ["Friday 25 December", ["friday"]],
  ])
  expect(openCount(groups[0].bookings)).toBe(2)
})

describe("applyChange", () => {
  const lists = { today: "2026-12-23", general: [b("g", { phone: null })], personal: [b("p")] }
  it("moves a booking between General and Personal", () => {
    const taken = applyChange(lists, { id: "g", action: "take" })
    expect(taken.general).toEqual([])
    expect(taken.personal.find((x) => x.id === "g")).toMatchObject({ taken: true, phone: null })
    const back = applyChange({ ...lists, general: [], personal: [b("g", { taken: true })] }, { id: "g", action: "give_back" })
    expect(back.general[0]).toMatchObject({ id: "g", taken: false, phone: null })
  })
  it("marks and reopens, and ignores a booking that's gone", () => {
    const done = applyChange(lists, { id: "p", action: "done" })
    expect(done.personal[0].status).toBe("done")
    expect(applyChange(done, { id: "p", action: "reopen" }).personal[0].status).toBe("booked")
    expect(applyChange(lists, { id: "x", action: "done" })).toBe(lists)
  })
})
