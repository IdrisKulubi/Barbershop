import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // forbidden() → app/forbidden.tsx with a real 403 (used by lib/auth/session.ts).
  experimental: { authInterrupts: true },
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
