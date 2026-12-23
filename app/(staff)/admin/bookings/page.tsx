import type { Metadata } from "next"
import Link from "next/link"
import { PlusIcon } from "lucide-react"

import { BookingFinder } from "@/components/staff/booking-finder"
import { PendingIcon } from "@/components/staff/pending-icon"
import { StaffHeader } from "@/components/staff/staff-header"
import { Button } from "@/components/ui/button"
import { findBookings } from "@/lib/admin-bookings"
import { requireRole } from "@/lib/auth/session"
import { readFilters } from "@/lib/booking-filters"
import { listPeople } from "@/lib/data/people"

export const metadata: Metadata = { title: "Bookings" }

type Params = Promise<Record<string, string | string[] | undefined>>

export default async function BookingsPage({ searchParams }: { searchParams: Params }) {
  const user = await requireRole("admin")
  const params = await searchParams
  const filters = readFilters((name) => [params[name]].flat()[0])
  const [found, people] = await Promise.all([findBookings(filters), listPeople()])

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-8 pb-28 md:py-12">
        <div className="flex items-center justify-between gap-4">
          <h1 className="type-headline">Bookings</h1>
          <Button nativeButton={false} render={<Link href="/admin/bookings/new" />}>
            <PendingIcon>
              <PlusIcon data-icon="inline-start" />
            </PendingIcon>
            Add booking
          </Button>
        </div>
        <BookingFinder
          initial={found}
          initialFilters={filters}
          people={[
            { value: "all", label: "Everyone" },
            { value: "general", label: "General" },
            ...people.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
      </main>
    </>
  )
}
