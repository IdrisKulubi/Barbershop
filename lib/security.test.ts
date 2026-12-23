// Rules that must hold for the whole code base, so a page or action added later can't quietly skip them.
import { createHash } from "node:crypto"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

import nextConfig from "../next.config"
import vercel from "../vercel.json"
import { motionScript, themeScript } from "./boot-scripts"
import { STRICT_PATHS, publicPolicy, strictPolicy } from "./security-headers"

const root = join(import.meta.dirname, "..")
const read = (path: string) => readFileSync(join(root, path), "utf8")
const files = (dir: string, name: RegExp) =>
  (readdirSync(join(root, dir), { recursive: true }) as string[]).filter((f) => name.test(f)).map((f) => join(dir, f))

describe("every way in checks who is asking", () => {
  // Open to anyone on purpose. Anything else must check before it does anything.
  const open = ["createBooking", "cancelBooking", "login", "logout"]

  it("each server action", () => {
    let checked = 0
    for (const file of files("lib/actions", /\.ts$/)) {
      for (const [, name, body] of read(file).matchAll(/export async function (\w+)([\s\S]*?)(?=\nexport |$)/g)) {
        if (open.includes(name)) continue
        checked++
        const wanted = file.includes("admin") || file.includes("people") ? /requireRole\("admin"\)/ : /require(User|Role|Me)\(|getCurrentUser\(/
        expect(body, `${file}: ${name}`).toMatch(wanted)
      }
    }
    expect(checked).toBeGreaterThan(8)
  })

  it("each staff page", () => {
    const pages = files("app/(staff)", /page\.tsx$/)
    expect(pages.length).toBeGreaterThan(6)
    for (const page of pages) {
      const text = read(page)
      if (/[\\/]login[\\/]/.test(page)) continue
      const wanted = /[\\/]admin[\\/]/.test(page) ? /requireRole\("admin"\)/ : /require(User|Role)\(/
      expect(text, page).toMatch(wanted)
    }
  })
})

describe("security headers", () => {
  it("the strict policy lets only our own scripts run, and nobody frame the page", () => {
    const hash = createHash("sha256").update(themeScript + motionScript).digest("base64")
    const policy = strictPolicy("abc", [hash])
    const scripts = policy.split("; ").find((p) => p.startsWith("script-src"))!
    expect(scripts).toBe(`script-src 'self' 'nonce-abc' 'strict-dynamic' 'sha256-${hash}'`)
    for (const p of [policy, publicPolicy]) {
      expect(p).toContain("frame-ancestors 'none'")
      expect(p).toContain("object-src 'none'")
      expect(p).toContain("base-uri 'self'")
    }
  })

  it("every strict page goes through the proxy, and never gets the looser policy as well", async () => {
    const matcher = read("proxy.ts").match(/matcher: \[(.*)\]/)![1]
    for (const path of STRICT_PATHS) expect(matcher).toContain(`"/${path}`)
    const rules = await nextConfig.headers!()
    const loose = rules.find((r) => r.headers.some((h) => h.value === publicPolicy))!
    const pattern = new RegExp(`^${loose.source}$`)
    for (const path of STRICT_PATHS) expect(pattern.test(`/${path}`) || pattern.test(`/${path}/x`), path).toBe(false)
    for (const path of ["/", "/privacy", "/api/times", "/bookings-not-ours"]) expect(pattern.test(path), path).toBe(true)
  })

  it("the nightly clean-up points at a real address", () => {
    for (const { path } of vercel.crons) expect(() => read(`app${path}/route.ts`)).not.toThrow()
  })
})
