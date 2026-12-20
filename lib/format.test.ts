import { describe, expect, it } from "vitest"

import { formatDuration, formatKsh, formatPhone, formatTime } from "@/lib/format"

describe("format", () => {
  it("KSh with non-breaking space and thousands separator", () => {
    expect(formatKsh(1500)).toBe("KSh\u00A01,500")
    expect(formatKsh(700)).toBe("KSh\u00A0700")
  })
  it("durations", () => {
    expect(formatDuration(45)).toBe("45\u00A0min")
    expect(formatDuration(60)).toBe("1\u00A0hr")
    expect(formatDuration(90)).toBe("1\u00A0hr 30\u00A0min")
  })
  it("12-hour times", () => {
    expect(formatTime("21:00")).toBe("9pm")
    expect(formatTime("08:30")).toBe("8:30am")
    expect(formatTime("12:00")).toBe("12pm")
    expect(formatTime("00:00")).toBe("12am")
  })
  it("Kenyan phone display", () => {
    expect(formatPhone("+254712345678")).toBe("+254 712 345 678")
  })
})
