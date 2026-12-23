import { createHash, timingSafeEqual } from "node:crypto"

import { logError } from "@/lib/log"
import { cleanUp } from "@/lib/retention"

const digest = (s: string) => createHash("sha256").update(s).digest()

/** Vercel calls this every night (vercel.json) with our CRON_SECRET. Without the secret, nobody can run it. */
export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" }
  const secret = process.env.CRON_SECRET
  const sent = request.headers.get("authorization") ?? ""
  if (!secret || !timingSafeEqual(digest(sent), digest(`Bearer ${secret}`))) {
    return Response.json({ error: "Not allowed" }, { status: 401, headers })
  }
  try {
    return Response.json(await cleanUp(), { headers })
  } catch (error) {
    logError("Clean-up failed", error)
    return Response.json({ error: "Failed" }, { status: 500, headers })
  }
}
