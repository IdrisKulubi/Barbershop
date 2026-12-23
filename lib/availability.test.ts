import { describe, expect, it } from "vitest"

import { freeTimes, nearestTimes } from "./availability"

const times = ["10:00", "10:30", "11:00"]
const open = new Set(["a", "b"])

describe("freeTimes", () => {
  it("only blocks the exact time, for that person", () => {
    const taken = [{ time: "10:00", providerId: "a" }]
    expect(freeTimes(times, taken, open, "a")).toEqual(["10:30", "11:00"])
    expect(freeTimes(times, taken, open, "b")).toEqual(times)
    expect(freeTimes(times, taken, open, null)).toEqual(times)
  })
  it("never takes more clients at one time than there are people", () => {
    const taken = [
      { time: "10:00", providerId: "a" },
      { time: "10:00", providerId: null },
    ]
    expect(freeTimes(times, taken, open, null)).toEqual(["10:30", "11:00"])
    expect(freeTimes(times, taken, open, "b")).toEqual(["10:30", "11:00"])
  })
  it("ignores bookings of someone switched off, and never offers them", () => {
    const taken = [{ time: "10:00", providerId: "gone" }]
    expect(freeTimes(times, taken, new Set(["a"]), null)).toEqual(times)
    expect(freeTimes(times, [], open, "gone")).toEqual([])
    expect(freeTimes(times, [], new Set(), null)).toEqual([])
  })
})

describe("nearestTimes", () => {
  it("offers the closest, in order", () => {
    expect(nearestTimes(["08:00", "10:00", "11:00", "11:30", "17:00"], "10:30")).toEqual(["10:00", "11:00", "11:30"])
    expect(nearestTimes([], "10:30")).toEqual([])
  })
})
