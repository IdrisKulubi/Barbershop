import { getBookingByToken } from "@/lib/bookings"
import { bookingCalendar } from "@/lib/calendar"
import { shop } from "@/lib/content"
import { logError } from "@/lib/log"
import { siteUrl } from "@/lib/site"

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  try {
    const booking = await getBookingByToken(token)
    if (!booking?.upcoming) return new Response("Not found", { status: 404 })
    const file = bookingCalendar(booking, {
      shopName: shop.name,
      address: shop.address,
      url: `${siteUrl}/booking/${token}`,
      now: new Date(),
    })
    return new Response(file, {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="alpha-king-${booking.reference}.ics"`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    logError("Calendar file failed", error)
    return new Response("Unavailable", { status: 503 })
  }
}
