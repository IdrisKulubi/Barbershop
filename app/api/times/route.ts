import type { NextRequest } from "next/server"

import { getFreeTimes } from "@/lib/bookings"
import { logError } from "@/lib/log"

/** GET /api/times?service=haircut&with=any&day=2026-12-28 → { times: ["08:00", …] }. Says nothing about who booked. */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams
  const headers = { "Cache-Control": "no-store" }
  try {
    const times = await getFreeTimes({ serviceId: q.get("service"), person: q.get("with"), dateKey: q.get("day") })
    return times ? Response.json({ times }, { headers }) : Response.json({ error: "Not found" }, { status: 404, headers })
  } catch (error) {
    logError("Free times failed", error)
    return Response.json({ error: "Unavailable" }, { status: 503, headers })
  }
}
