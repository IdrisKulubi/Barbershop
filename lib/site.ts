// Site-wide constants for metadata, sharing and structured data.

/**
 * Absolute origin of the site. Set NEXT_PUBLIC_SITE_URL once the client's domain is known
 * (e.g. https://kinyozilounge.co.ke). On Vercel the production URL is used automatically.
 */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
).replace(/\/$/, "")

/**
 * Brand colours as plain hex, for places CSS variables can't reach: generated images (`next/og`),
 * `viewport.themeColor`. Mirrors DESIGN.md §1. Components must keep using the Tailwind tokens.
 */
export const brandHex = {
  obsidian: "#121110",
  bone: "#F3EEE6",
  stone: "#A39C92",
  brass: "#C8A165",
  paper: "#F6F2EB",
} as const
