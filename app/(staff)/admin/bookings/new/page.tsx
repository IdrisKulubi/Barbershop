import type { Metadata } from "next"

import { AddBookingForm } from "@/components/staff/admin-booking-forms"
import { BackLink } from "@/components/staff/back-link"
import { StaffHeader } from "@/components/staff/staff-header"
import { listAssignable } from "@/lib/admin-bookings"
import { requireRole } from "@/lib/auth/session"
import { shopTimeOf } from "@/lib/booking"
import { listServices } from "@/lib/data/services"

export const metadata: Metadata = { title: "Add a booking" }

export default async function NewBookingPage() {
  const user = await requireRole("admin")
  const [services, people] = await Promise.all([listServices(), listAssignable()])
  const { dateKey, time } = shopTimeOf(new Date())

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-8 px-5 py-8 pb-28 md:py-12">
        <div className="flex flex-col gap-6">
          <BackLink href="/admin/bookings">Bookings</BackLink>
          <div className="flex flex-col gap-2">
            <h1 className="type-headline">Add a booking</h1>
            <p className="type-body text-muted-foreground">For clients who call or walk in.</p>
          </div>
        </div>
        <AddBookingForm
          date={dateKey}
          time={time}
          services={services.filter((s) => s.isActive).map((s) => ({ value: s.id, label: s.name }))}
          people={[{ value: "general", label: "General (anyone)" }, ...people.map((p) => ({ value: p.id, label: p.name }))]}
        />
      </main>
    </>
  )
}
