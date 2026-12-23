import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon, CheckIcon, LogOutIcon } from "lucide-react"

import { PasswordForm } from "@/components/staff/password-form"
import { StaffHeader } from "@/components/staff/staff-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { logout } from "@/lib/actions/account"
import { homeForRole } from "@/lib/auth/credentials"
import { requireUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Your account" }

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ changed?: string }> }) {
  const user = await requireUser()
  const { changed } = await searchParams

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-lg flex-col gap-10 px-5 py-8 pb-28 md:py-12">
        <div className="flex flex-col items-start gap-4">
          <Button variant="ghost" nativeButton={false} render={<Link href={homeForRole(user.role)} />} className="-ml-4">
            <ArrowLeftIcon data-icon="inline-start" />
            Bookings
          </Button>
          <div className="flex flex-col gap-1">
            <h1 className="type-headline">{user.fullName}</h1>
            <p className="type-body text-muted-foreground">
              {user.role === "admin" ? "Admin" : "Provider"} · {user.username}
            </p>
          </div>
        </div>
        <section aria-labelledby="password-title" className="flex flex-col gap-6 border-t pt-8">
          <h2 id="password-title" className="type-title">
            Change your password
          </h2>
          {changed && (
            <Alert>
              <CheckIcon />
              <AlertDescription>Password changed. Your other devices have been logged out.</AlertDescription>
            </Alert>
          )}
          <PasswordForm username={user.username} askCurrent submitLabel="Change password" />
        </section>
        <form action={logout} className="border-t pt-8">
          <Button type="submit" variant="outline" size="lg" className="w-full">
            <LogOutIcon data-icon="inline-start" />
            Log out
          </Button>
        </form>
      </main>
    </>
  )
}
