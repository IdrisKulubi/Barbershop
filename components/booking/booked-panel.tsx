"use client"

import * as React from "react"
import { CalendarPlusIcon, CheckIcon, LinkIcon, MessageCircleIcon } from "lucide-react"
import { toast } from "sonner"

import { BookingDetails } from "@/components/booking/booking-details"
import { Button } from "@/components/ui/button"
import { buildBookingMessage, whatsappLink } from "@/lib/booking"
import type { BookingView } from "@/lib/bookings"
import { bookedCopy as copy, bookingCopy, shop } from "@/lib/content"

type Props = { booking: BookingView; token: string; onDone: () => void }

/** The last screen of the booking flow. */
export function BookedPanel({ booking, token, onDone }: Props) {
  const path = `/booking/${token}`
  const heading = React.useRef<HTMLHeadingElement>(null)
  React.useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin + path)
      toast(copy.linkCopied)
    } catch {
      toast(copy.linkCopyFailed)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-6 py-6">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-accent">
            <CheckIcon className="size-5 text-brand" />
          </span>
          <h3 ref={heading} tabIndex={-1} className="type-title outline-none">
            {copy.title}
          </h3>
        </div>
        <BookingDetails booking={booking} />
        <p className="type-caption text-muted-foreground">{bookingCopy.timeNote}</p>
        <div className="flex flex-col gap-3">
          <Button size="lg" nativeButton={false} render={<a href={`${path}/calendar`} />}>
            <CalendarPlusIcon data-icon="inline-start" />
            {copy.addToCalendar}
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button type="button" variant="outline" onClick={copyLink}>
              <LinkIcon data-icon="inline-start" />
              {copy.copyLink}
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              className="px-3"
              render={
                <a
                  href={whatsappLink(shop.whatsapp, buildBookingMessage(booking))}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${copy.whatsapp} (opens WhatsApp)`}
                />
              }
            >
              <MessageCircleIcon data-icon="inline-start" />
              {copy.whatsapp}
            </Button>
          </div>
          <p className="type-caption text-muted-foreground">{copy.linkNote}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t px-6 py-4">
        <Button variant="ghost" nativeButton={false} render={<a href={path} />} className="-ml-4">
          {copy.open}
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          {copy.done}
        </Button>
      </div>
    </div>
  )
}
