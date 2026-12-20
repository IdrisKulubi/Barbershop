import type { MetadataRoute } from "next"

import { siteUrl } from "@/lib/site"

// One-page site. /design-system is internal (noindex) and left out.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: siteUrl, lastModified: new Date(), changeFrequency: "monthly", priority: 1 }]
}
