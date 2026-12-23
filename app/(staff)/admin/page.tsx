import type { Metadata } from "next"
import { CalendarIcon } from "lucide-react"

import { StaffHeader } from "@/components/staff/staff-header"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { requireRole } from "@/lib/auth/session"

export const metadata: Metadata = { title: "The shop today" }

export default async function AdminPage() {
  const user = await requireRole("admin")

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="page-container flex flex-col gap-8 py-8 pb-28 md:py-12">
        <h1 className="type-headline">The shop today</h1>
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarIcon />
            </EmptyMedia>
            <EmptyTitle>Nothing to show yet</EmptyTitle>
            <EmptyDescription>Bookings and numbers for the shop show up here once clients can book online.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </main>
    </>
  )
}
