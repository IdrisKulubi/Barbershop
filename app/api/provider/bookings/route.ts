import { getCurrentUser } from "@/lib/auth/session"
import { logError } from "@/lib/log"
import { listProviderBookings } from "@/lib/provider-bookings"

/**
 * The provider's latest lists, for the 30 second refresh. A route, not a server action: actions run one at a time, so a
 * refresh stuck on a bad connection would hold up every tap after it.
 */
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" }
  try {
    const user = await getCurrentUser()
    if (!user || user.mustChangePassword) return Response.json({ error: "Log in" }, { status: 401, headers })
    if (user.role !== "provider" || !user.providerId) return Response.json({ error: "Not allowed" }, { status: 403, headers })
    return Response.json(await listProviderBookings({ userId: user.id, providerId: user.providerId }), { headers })
  } catch (error) {
    logError("Provider bookings failed", error)
    return Response.json({ error: "Unavailable" }, { status: 503, headers })
  }
}
