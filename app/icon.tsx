import { ImageResponse } from "next/og"

import { shop } from "@/lib/content"
import { brandHex } from "@/lib/site"

// Placeholder mark until the client's logo exists: brass initial on Obsidian.
export const size = { width: 32, height: 32 }
export const contentType = "image/png"

export default function Icon() {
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
          borderRadius: 8,
          fontSize: 22,
          fontWeight: 600,
        }}
      >
        {shop.name.charAt(0)}
      </div>
    ),
    size
  )
}
