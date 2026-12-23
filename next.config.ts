import type { NextConfig } from "next"

import { commonHeaders, publicPolicy, STRICT_PATHS } from "./lib/security-headers"

const nextConfig: NextConfig = {
  // forbidden() → app/forbidden.tsx with a real 403 (used by lib/auth/session.ts).
  experimental: { authInterrupts: true },
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: commonHeaders },
      // The address of a client's booking page is its key: never pass it on, never list it, never keep a copy.
      {
        source: "/booking/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
        ],
      },
      // The rest get their own, stricter one from proxy.ts.
      { source: `/((?!(?:${STRICT_PATHS.join("|")})(?:/|$)).*)`, headers: [{ key: "Content-Security-Policy", value: publicPolicy }] },
    ]
  },
  images: {
    // Client photos (local, /public) go through the Next optimizer in these formats.
    formats: ["image/avif", "image/webp"],
    // Required in Next 16. 60 for photos (small on mobile data), 75 default.
    qualities: [45, 60, 75],
    // Placeholder photos use a custom Unsplash loader (components/site/photo.tsx); allowed here as a fallback.
    remotePatterns: [new URL("https://images.unsplash.com/**")],
  },
}

export default nextConfig
