import { describe, expect, it } from "vitest"

import { categoryTiles, fromPrice, services } from "@/lib/content"

describe("fromPrice", () => {
  it("is the lowest price in the category", () => {
    for (const tile of categoryTiles) {
      const prices = services.filter((s) => s.category === tile.id).map((s) => s.priceKsh)
      expect(prices.length).toBeGreaterThan(0)
      expect(fromPrice(tile.id)).toBe(Math.min(...prices))
    }
  })
})

describe("services", () => {
  it("marks at most one service per category as popular", () => {
    const counts = new Map<string, number>()
    for (const s of services.filter((x) => x.popular)) counts.set(s.category, (counts.get(s.category) ?? 0) + 1)
    for (const n of counts.values()) expect(n).toBeLessThanOrEqual(1)
  })

  it("has unique ids", () => {
    expect(new Set(services.map((s) => s.id)).size).toBe(services.length)
  })
})
