import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { CalendarPlusIcon, MapPinIcon, PhoneIcon } from "lucide-react"

import { BookingDetails } from "@/components/booking/booking-details"
import { CancelBooking } from "@/components/booking/cancel-booking"
import { Button } from "@/components/ui/button"
import { getBookingByToken } from "@/lib/bookings"
import { bookedCopy as copy, bookingCopy, shop, visitIntro } from "@/lib/content"

export const metadata: Metadata = {
  title: copy.pageTitle,
  robots: { index: false, follow: false },
  // The address is the key to this booking: never pass it on to the sites linked from here.
  referrer: "no-referrer",
}

/** A client's own booking, opened with the private link they got when booking. */
export default async function BookingPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const booking = await getBookingByToken(token)
  if (!booking) notFound()

  const cancelled = booking.status === "cancelled"
  const title = cancelled ? copy.cancelledTitle : booking.upcoming ? copy.title : copy.pastTitle
  const intro = cancelled ? copy.cancelledBody : booking.upcoming ? bookingCopy.timeNote : copy.pastBody

  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-svh w-full max-w-lg flex-col gap-8 px-5 py-10 md:py-16">
      <Link href="/" className="flex min-h-11 items-center gap-3 self-start font-semibold tracking-tight">
        <Image src="/logo.png" alt="" width={40} height={40} className="size-10 rounded-full" />
        {shop.name}
      </Link>
      <div className="flex flex-col gap-3">
        <h1 className="type-headline">{title}</h1>
        <p className="type-body text-muted-foreground">{intro}</p>
      </div>
      <BookingDetails booking={booking} />
      {booking.upcoming ? (
        <div className="flex flex-col gap-3">
          <Button size="lg" nativeButton={false} render={<a href={`/booking/${token}/calendar`} />}>
            <CalendarPlusIcon data-icon="inline-start" />
            {copy.addToCalendar}
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" nativeButton={false} render={<a href={shop.mapsUrl} target="_blank" rel="noopener noreferrer" />}>
              <MapPinIcon data-icon="inline-start" />
              {visitIntro.directions}
            </Button>
            <Button variant="outline" nativeButton={false} render={<a href={`tel:${shop.phone}`} />}>
              <PhoneIcon data-icon="inline-start" />
              {bookingCopy.call}
            </Button>
          </div>
          <CancelBooking token={token} />
        </div>
      ) : (
        <Button size="lg" nativeButton={false} render={<Link href="/#services" />} className="self-start">
          {copy.again}
        </Button>
      )}
    </main>
  )
}
