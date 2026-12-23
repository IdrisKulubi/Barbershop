// What browsers may load and do on our pages. Used by next.config.ts (public pages) and proxy.ts (staff and booking pages).

const dev = process.env.NODE_ENV === "development"

function policy(scripts: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' ${scripts}${dev ? " 'unsafe-eval'" : ""}`,
    // Style attributes (charts, animations) and the toast library need inline styles. They can't run code.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://images.unsplash.com",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // Nobody can put our pages in a frame and trick people into tapping them.
    "frame-ancestors 'none'",
  ].join("; ")
}

/**
 * The public pages are built once and served as files, so they can't carry a fresh nonce: inline scripts are allowed.
 * They show no one's data, and nothing typed by a visitor.
 */
export const publicPolicy = policy("'unsafe-inline'")

/** Staff and booking pages: only scripts with this request's nonce, or one of our two known inline scripts, may run. */
export const strictPolicy = (nonce: string, hashes: string[]) =>
  policy([`'nonce-${nonce}'`, "'strict-dynamic'", ...hashes.map((h) => `'sha256-${h}'`)].join(" "))

/** The first part of every address that gets the strict policy. */
export const STRICT_PATHS = ["login", "provider", "admin", "account", "change-password", "booking"]

export const commonHeaders = [
  // Only ever over https, for two years.
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
]
