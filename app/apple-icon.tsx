import { ImageResponse } from "next/og"

import { shop } from "@/lib/content"
import { brandHex } from "@/lib/site"

// Home-screen icon (iOS rounds the corners itself, so the square is full-bleed).
export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: brandHex.obsidian,
          color: brandHex.brass,
          fontSize: 112,
          fontWeight: 600,
        }}
      >
        {shop.name.charAt(0)}
      </div>
    ),
    size
  )
}
