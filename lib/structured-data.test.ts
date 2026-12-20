import { describe, expect, it } from "vitest"

import { shop } from "@/lib/content"
import { localBusinessJsonLd, priceRange, serializeJsonLd } from "@/lib/structured-data"

describe("structured data", () => {
  const ld = localBusinessJsonLd("https://example.co.ke")

  it("describes the shop", () => {
    expect(ld["@type"]).toBe("HairSalon")
    expect(ld.name).toBe(shop.name)
    expect(ld.url).toBe("https://example.co.ke")
    expect(ld.address.addressCountry).toBe("KE")
    expect(ld.telephone).toBe(shop.phone)
  })

  it("covers every open day exactly once, grouping equal hours", () => {
    const days = ld.openingHoursSpecification.flatMap((s) => s.dayOfWeek)
    const openDays = Object.values(shop.hours).filter(Boolean).length
    expect(days).toHaveLength(openDays)
    expect(new Set(days).size).toBe(openDays)
    expect(ld.openingHoursSpecification.length).toBeLessThan(openDays)
  })

  it("gives a KSh price range with plain spaces", () => {
    expect(priceRange()).toMatch(/^KSh [\d,]+–KSh [\d,]+$/)
  })

  it("can't break out of the script tag", () => {
    expect(serializeJsonLd({ a: "</script><b>" })).not.toContain("<")
  })
})
