import type { Metadata } from "next"
import Link from "next/link"
import { ChevronRightIcon, PlusIcon } from "lucide-react"

import { PendingIcon } from "@/components/staff/pending-icon"
import { LoginBadge, PersonAvatar } from "@/components/staff/person-bits"
import { StaffHeader } from "@/components/staff/staff-header"
import { Button } from "@/components/ui/button"
import { requireRole } from "@/lib/auth/session"
import { listPeople } from "@/lib/data/people"

export const metadata: Metadata = { title: "People" }

export default async function PeoplePage() {
  const user = await requireRole("admin")
  const people = await listPeople()

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-8 pb-28 md:py-12">
        <div className="flex items-center justify-between gap-4">
          <h1 className="type-headline">People</h1>
          <Button nativeButton={false} render={<Link href="/admin/people/new" />}>
            <PendingIcon>
              <PlusIcon data-icon="inline-start" />
            </PendingIcon>
            Add person
          </Button>
        </div>
        <ul className="flex flex-col divide-y rounded-4xl border bg-card">
          {people.map((p) => (
            <li key={p.id} className="first:*:rounded-t-4xl last:*:rounded-b-4xl">
              <Link
                href={`/admin/people/${p.id}`}
                className="flex min-h-20 items-center gap-4 px-5 py-3 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 active:bg-muted"
              >
                <PersonAvatar name={p.name} photo={p.photo} className="size-12" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="type-body truncate font-medium">{p.name}</span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <LoginBadge status={p.status} />
                    {!p.isBookable && p.status !== "off" && (
                      <span className="type-caption text-muted-foreground">Not on the site</span>
                    )}
                  </span>
                </span>
                <PendingIcon className="size-5 shrink-0">
                  <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                </PendingIcon>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
