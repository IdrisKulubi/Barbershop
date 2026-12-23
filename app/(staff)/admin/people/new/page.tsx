import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon } from "lucide-react"

import { AddPersonForm } from "@/components/staff/person-forms"
import { PendingIcon } from "@/components/staff/pending-icon"
import { StaffHeader } from "@/components/staff/staff-header"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Add a person" }

export default async function NewPersonPage() {
  const user = await requireRole("admin")

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-8 px-5 py-8 pb-28 md:py-12">
        <div className="flex flex-col items-start gap-4">
          <Button variant="ghost" nativeButton={false} render={<Link href="/admin/people" />} className="-ml-4">
            <PendingIcon>
              <ArrowLeftIcon data-icon="inline-start" />
            </PendingIcon>
            People
          </Button>
          <h1 className="type-headline">Add a person</h1>
        </div>
        <AddPersonForm />
      </main>
    </>
  )
}
