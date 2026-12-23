import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PhoneIcon } from "lucide-react"

import { BookingStatusButtons, ChangeBookingForm, RemoveClient } from "@/components/staff/admin-booking-forms"
import { StatusBadge } from "@/components/staff/admin-booking-row"
import { BackLink } from "@/components/staff/back-link"
import { StaffHeader } from "@/components/staff/staff-header"
import { Button } from "@/components/ui/button"
import { getAdminBooking, listAssignable, type AdminBookingDetail } from "@/lib/admin-bookings"
import { requireRole } from "@/lib/auth/session"
import { formatDateKey } from "@/lib/booking"
import { KEEP_MONTHS } from "@/lib/content"
import { formatKsh, formatPhone, formatTime } from "@/lib/format"

export const metadata: Metadata = { title: "Booking" }

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" })

function withWhom(b: AdminBookingDetail) {
  if (!b.personName) return "General, not taken yet"
  return `${b.personName} (${b.takenAt ? "from General" : "asked for"})`
}

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("admin")
  const [b, people] = await Promise.all([getAdminBooking((await params).id), listAssignable()])
  if (!b) notFound()

  // Someone switched off can keep the booking, so they must stay in the list.
  const choices = [{ value: "general", label: "General (anyone)" }, ...people.map((p) => ({ value: p.id, label: p.name }))]
  if (b.personId && !people.some((p) => p.id === b.personId)) {
    choices.push({ value: b.personId, label: `${b.personName} (switched off)` })
  }
  const facts = [
    ["Service", b.serviceName],
    ["With", withWhom(b)],
    ["Price", b.priceKsh === null ? null : formatKsh(b.priceKsh)],
    ["Phone", b.phone && formatPhone(b.phone)],
    ["Note", b.note],
    ["Reference", b.reference],
    ["Booked", `${when.format(b.createdAt)}${b.addedBy ? ` by ${b.addedBy}` : ", online"}`],
    ["Last change", b.changedBy && `${when.format(b.updatedAt)} by ${b.changedBy}`],
  ].filter(([, value]) => value)

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-10 px-5 py-8 pb-28 md:py-12">
        <div className="flex flex-col gap-6">
          <BackLink href="/admin/bookings">Bookings</BackLink>
          <div className="flex flex-col items-start gap-2">
            <h1 className="type-headline max-w-full wrap-break-word">{b.clientName}</h1>
            <p className="type-body text-muted-foreground">
              {formatDateKey(b.dateKey)}, {formatTime(b.time)}
            </p>
            <StatusBadge status={b.status} />
          </div>
          <dl className="flex flex-col divide-y rounded-4xl border bg-card px-5">
            {facts.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-6 py-3">
                <dt className="type-body shrink-0 text-muted-foreground">{label}</dt>
                <dd className="type-body min-w-0 text-right wrap-break-word">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-3">
            {b.phone && (
              <Button variant="outline" size="lg" nativeButton={false} className="w-full" render={<a href={`tel:${b.phone}`} />}>
                <PhoneIcon data-icon="inline-start" />
                Call
              </Button>
            )}
            {(b.phone || b.status === "booked") && <BookingStatusButtons booking={b} />}
          </div>
        </div>

        {b.status === "booked" && (
          <section aria-labelledby="change-title" className="flex flex-col gap-6 border-t pt-8">
            <h2 id="change-title" className="type-title">
              Change person, day or time
            </h2>
            <ChangeBookingForm booking={b} people={choices} />
          </section>
        )}

        {b.phone && !(b.status === "booked" && !b.started) && (
          <section aria-labelledby="remove-title" className="flex flex-col gap-6 border-t pt-8">
            <div className="flex flex-col gap-2">
              <h2 id="remove-title" className="type-title">
                Client&apos;s details
              </h2>
              <p className="type-body text-muted-foreground">
                If the client asks you to delete their details, do it here. Otherwise they&apos;re removed after {KEEP_MONTHS} months.
              </p>
            </div>
            <RemoveClient bookingId={b.id} />
          </section>
        )}
      </main>
    </>
  )
}
