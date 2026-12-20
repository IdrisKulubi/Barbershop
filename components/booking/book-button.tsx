"use client"

import { CalendarIcon } from "lucide-react"

import { useBooking } from "@/components/booking/booking-provider"
import { Button } from "@/components/ui/button"

type BookButtonProps = Omit<React.ComponentProps<typeof Button>, "render" | "nativeButton"> & {
  /** Preselect a service in the booking flow. */
  serviceId?: string
  /** Preselect a barber in the booking flow. */
  barberId?: string
  label?: string
  icon?: boolean
}

/**
 * Every "Book" action in the site goes through this component. It opens the booking flow
 * (components/booking). Without JS, or outside a BookingProvider, it is a plain link to the services list.
 */
export function BookButton({
  serviceId,
  barberId,
  label = "Book a chair",
  icon = true,
  onClick,
  ...props
}: BookButtonProps) {
  const booking = useBooking()

  return (
    <Button
      nativeButton={false}
      render={<a href="#services" aria-haspopup="dialog" />}
      onClick={(e) => {
        onClick?.(e)
        if (!booking) return
        e.preventDefault()
        booking.open({ serviceId, barberId, opener: e.currentTarget })
      }}
      {...props}
    >
      {icon && <CalendarIcon data-icon="inline-start" />}
      {label}
    </Button>
  )
}
