// JSON-LD for local search (REQUIREMENTS §8.3). Built from lib/content.ts, so real data drops in.

import { formatKsh } from "@/lib/format"
import { DAYS, type Day } from "@/lib/hours"
import { hero, seo, shop, type Service } from "@/lib/content"

const SCHEMA_DAY: Record<Day, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
}

/** Undefined (left out of the JSON-LD) until prices are known. */
export function priceRange(services: Service[]): string | undefined {
  const prices = services.flatMap((s) => s.priceKsh ?? [])
  if (!prices.length) return undefined
  return `${formatKsh(Math.min(...prices))}–${formatKsh(Math.max(...prices))}`.replace(/\u00A0/g, " ")
}

export function localBusinessJsonLd(siteUrl: string, services: Service[]) {
  // Consecutive days with identical hours share one spec, as Google prefers.
  const groups: { days: Day[]; opens: string; closes: string }[] = []
  for (const day of DAYS) {
    const h = shop.hours[day]
    if (!h) continue
    const last = groups.at(-1)
    if (last && last.opens === h.open && last.closes === h.close && DAYS.indexOf(last.days.at(-1)!) === DAYS.indexOf(day) - 1) {
      last.days.push(day)
    } else {
      groups.push({ days: [day], opens: h.open, closes: h.close })
    }
  }

  return {
    "@context": "https://schema.org",
    "@type": "HairSalon",
    "@id": `${siteUrl}/#business`,
    name: shop.name,
    description: seo.description,
    url: siteUrl,
    image: new URL(hero.photo.src, siteUrl).href,
    telephone: shop.phone,
    priceRange: priceRange(services),
    currenciesAccepted: "KES",
    address: {
      "@type": "PostalAddress",
      streetAddress: shop.address,
      addressLocality: "Nairobi",
      addressRegion: "Nairobi",
      addressCountry: "KE",
    },
    areaServed: { "@type": "City", name: "Nairobi" },
    hasMap: shop.mapsUrl,
    openingHoursSpecification: groups.map((g) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: g.days.map((d) => SCHEMA_DAY[d]),
      opens: g.opens,
      closes: g.closes,
    })),
    sameAs: [shop.instagram, shop.tiktok].filter(Boolean),
  }
}

/** Safe to put inside <script>: `<` can't close the tag (Next.js JSON-LD guide). */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
