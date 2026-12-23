import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeftIcon } from "lucide-react"

import { LoginBadge, PersonAvatar } from "@/components/staff/person-bits"
import { EditPersonForm, LoginSection } from "@/components/staff/person-forms"
import { PendingIcon } from "@/components/staff/pending-icon"
import { StaffHeader } from "@/components/staff/staff-header"
import { Button } from "@/components/ui/button"
import { MoveToGeneral } from "@/components/staff/admin-booking-forms"
import { countUpcoming } from "@/lib/admin-bookings"
import { requireRole } from "@/lib/auth/session"
import { getPerson, type Person } from "@/lib/data/people"

export const metadata: Metadata = { title: "Person" }

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Nairobi" })

function loginNote({ status, login }: Person): string {
  if (status === "none" || !login) return "Give them a login so they can see their bookings."
  if (status === "off") return "They can't log in and aren't on the site."
  if (status === "expired") return "Their temporary password ran out. Reset it to give them a new one."
  if (status === "waiting") {
    const until = login.temporaryPasswordExpiresAt
    return `They haven't chosen their own password yet.${until ? ` The temporary one works until ${when.format(until)}.` : ""}`
  }
  return login.lastLoginAt ? `Last logged in ${when.format(login.lastLoginAt)}.` : "They haven't logged in yet."
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("admin")
  const person = await getPerson((await params).id)
  if (!person) notFound()
  const { login } = person
  const upcoming = await countUpcoming(person.id)

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-10 px-5 py-8 pb-28 md:py-12">
        <div className="flex flex-col items-start gap-6">
          <Button variant="ghost" nativeButton={false} render={<Link href="/admin/people" />} className="-ml-4">
            <PendingIcon>
              <ArrowLeftIcon data-icon="inline-start" />
            </PendingIcon>
            People
          </Button>
          <div className="flex items-center gap-4">
            <PersonAvatar name={person.name} photo={person.photo} className="size-16" />
            <div className="flex flex-col items-start gap-1">
              <h1 className="type-headline">{person.name}</h1>
              <LoginBadge status={person.status} />
            </div>
          </div>
        </div>

        {upcoming > 0 && (
          <section aria-labelledby="bookings-title" className="flex flex-col gap-6 border-t pt-8">
            <div className="flex flex-col gap-2">
              <h2 id="bookings-title" className="type-title">
                {upcoming} {upcoming === 1 ? "booking" : "bookings"} ahead
              </h2>
              <p className="type-body text-muted-foreground">
                {person.status === "off"
                  ? "They're switched off, so nobody sees these clients. Move them to General, or give them to someone one by one."
                  : "If they're away, move these to General so someone else can take them."}
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                className="w-full"
                render={<Link href={`/admin/bookings?person=${person.id}`} />}
              >
                See them
              </Button>
              <MoveToGeneral providerId={person.id} name={person.name} count={upcoming} />
            </div>
          </section>
        )}

        <section aria-labelledby="login-title" className="flex flex-col gap-6 border-t pt-8">
          <div className="flex flex-col gap-2">
            <h2 id="login-title" className="type-title">
              Login
            </h2>
            <p className="type-body text-muted-foreground">{loginNote(person)}</p>
          </div>
          <LoginSection
            providerId={person.id}
            name={person.name}
            hasLogin={login !== null}
            isActive={login?.isActive ?? false}
          />
        </section>

        <section aria-labelledby="details-title" className="flex flex-col gap-6 border-t pt-8">
          <h2 id="details-title" className="type-title">
            Details
          </h2>
          {/* The key brings in the username field once a login is made. */}
          <EditPersonForm
            key={login ? "with-login" : "no-login"}
            providerId={person.id}
            name={person.name}
            isBookable={person.isBookable}
            login={login && { username: login.username, phone: login.phone ?? "" }}
          />
        </section>
      </main>
    </>
  )
}
