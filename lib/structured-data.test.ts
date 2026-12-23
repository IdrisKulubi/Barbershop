import { describe, expect, it } from "vitest"

import { services, shop } from "@/lib/content"
import { localBusinessJsonLd, priceRange, serializeJsonLd } from "@/lib/structured-data"

describe("structured data", () => {
  const ld = localBusinessJsonLd("https://example.co.ke", services)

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

  it("gives a KSh price range with plain spaces, or none while prices are unknown", () => {
    if (services.some((s) => s.priceKsh !== undefined)) expect(priceRange(services)).toMatch(/^KSh [\d,]+–KSh [\d,]+$/)
    else expect(JSON.stringify(ld)).not.toContain("priceRange")
  })

  it("can't break out of the script tag", () => {
    expect(serializeJsonLd({ a: "</script><b>" })).not.toContain("<")
  })

  it("gives the business photo as an absolute URL", () => {
    expect(localBusinessJsonLd("https://example.com", services).image).toMatch(/^https:\/\/[^/]+\/\S+\.jpg$/)
  })
})
