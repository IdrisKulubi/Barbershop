import { describe, expect, it } from "vitest"

import { categoryTiles, fromPrice, services } from "@/lib/content"

describe("fromPrice", () => {
  it("is the lowest price in the category, or null while any price is missing", () => {
    for (const tile of categoryTiles) {
      const prices = services.filter((s) => s.category === tile.id).map((s) => s.priceKsh)
      expect(prices.length).toBeGreaterThan(0)
      const known = prices.filter((p) => p !== undefined)
      expect(fromPrice(services, tile.id)).toBe(known.length === prices.length ? Math.min(...known) : null)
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

describe("gallery", () => {
  it("has 6–12 photos, none repeated from the hero or category tiles, all with alt text", async () => {
    const { gallery, photos } = await import("@/lib/content")
    expect(gallery.length).toBeGreaterThanOrEqual(6)
    expect(gallery.length).toBeLessThanOrEqual(12)
    const onPage = new Set([photos.hero.src, ...categoryTiles.map((t) => t.image.src)])
    for (const img of gallery) {
      expect(onPage.has(img.src)).toBe(false)
      expect(img.alt.length).toBeGreaterThan(10)
    }
    expect(new Set(gallery.map((g) => g.src)).size).toBe(gallery.length)
  })
})
