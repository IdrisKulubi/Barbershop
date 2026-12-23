import type { Metadata } from "next"

import { ProviderBoard } from "@/components/staff/provider-board"
import { StaffHeader } from "@/components/staff/staff-header"
import { requireRole } from "@/lib/auth/session"
import { listProviderBookings } from "@/lib/provider-bookings"

export const metadata: Metadata = { title: "Your bookings" }

export default async function ProviderPage() {
  const user = await requireRole("provider")
  if (!user.providerId) throw new Error("This login has no provider profile.")
  const bookings = await listProviderBookings({ userId: user.id, providerId: user.providerId })

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-8 pb-32 md:py-12">
        <h1 className="type-headline">Your bookings</h1>
        <ProviderBoard initial={bookings} />
      </main>
    </>
  )
}
