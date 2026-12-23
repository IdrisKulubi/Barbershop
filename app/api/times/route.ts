import type { NextRequest } from "next/server"

import db from "@/db/drizzle"
import { getFreeTimes } from "@/lib/bookings"
import { logError } from "@/lib/log"
import { clientAddress, takeAttempt } from "@/lib/rate-limit"

/** GET /api/times?service=haircut&with=any&day=2026-12-28 → { times: ["08:00", …] }. Says nothing about who booked. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const headers = { "Cache-Control": "no-store" }
  try {
    // Together, so the limit adds no waiting. High: on mobile data, many people share one address.
    const [allowed, times] = await Promise.all([
      takeAttempt(db, { scope: "times", value: clientAddress(request.headers), max: 300, windowMinutes: 10 }),
      getFreeTimes({ serviceId: q.get("service"), person: q.get("with"), dateKey: q.get("day") }),
    ])
    if (!allowed) return Response.json({ error: "Too many requests" }, { status: 429, headers })
    return times ? Response.json({ times }, { headers }) : Response.json({ error: "Not found" }, { status: 404, headers })
  } catch (error) {
    logError("Free times failed", error)
    return Response.json({ error: "Unavailable" }, { status: 503, headers })
  }
}
