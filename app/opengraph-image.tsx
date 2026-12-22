import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"

import { hero, shop } from "@/lib/content"
import { brandHex } from "@/lib/site"

// Shared on WhatsApp, X, Facebook etc. Obsidian + brass + headline (DESIGN.md §1).
export const alt = `${shop.name}: ${hero.headline.before} ${hero.headline.emphasis} ${hero.headline.after}`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

// Satori needs TTF/OTF (not the woff2 next/font serves). Instrument Serif (OFL, assets/fonts/) for the headline;
// small text stays sans (DESIGN.md: serif only for big headlines), using the Geist that next/og ships. Once custom
// fonts are passed Satori uses only those, so the sans has to be passed explicitly too.
const SERIF_PATH = join(process.cwd(), "assets/fonts/InstrumentSerif-Regular.ttf")
const SANS_PATH = join(process.cwd(), "node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf")

export default async function Image() {
  const serif = existsSync(SERIF_PATH) ? await readFile(SERIF_PATH) : null
  const sans = serif && existsSync(SANS_PATH) ? await readFile(SANS_PATH) : null

  const logo = `data:image/png;base64,${(await readFile(join(process.cwd(), "public/logo.png"))).toString("base64")}`

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: brandHex.obsidian,
          color: brandHex.bone,
          ...(sans ? { fontFamily: "Sans" } : {}),
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: brandHex.stone, letterSpacing: 4 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- Satori renders plain <img> only */}
          <img src={logo} alt="" width={112} height={112} style={{ borderRadius: 999 }} />
          {`${shop.area.toUpperCase()} · NAIROBI`}
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            fontSize: serif ? 112 : 96,
            lineHeight: 1.05,
            maxWidth: 980,
            // Satori crashes on `fontFamily: undefined`, so only set it when the font is loaded.
            ...(serif ? { fontFamily: "Instrument Serif" } : {}),
          }}
        >
          {`${hero.headline.before} `}
          <span style={{ color: brandHex.brass, marginLeft: 24, marginRight: 24 }}>
            {hero.headline.emphasis}
          </span>
          {hero.headline.after}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30, color: brandHex.stone }}>
          <span style={{ color: brandHex.bone }}>{shop.name}</span>
          <span>Cuts · Shaves · Massage · Spa</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: serif
        ? [
            ...(sans ? [{ name: "Sans", data: sans, style: "normal" as const, weight: 400 as const }] : []),
            { name: "Instrument Serif", data: serif, style: "normal" as const, weight: 400 as const },
          ]
        : undefined,
    }
  )
}
