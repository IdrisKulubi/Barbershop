import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthScreen } from "@/components/staff/auth-screen"
import { PasswordForm } from "@/components/staff/password-form"
import { Button } from "@/components/ui/button"
import { logout } from "@/lib/actions/account"
import { requireUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Choose your password" }

/** Right after a temporary password: nothing else opens until this is done. */
export default async function ChangePasswordPage() {
  const user = await requireUser({ allowPasswordChangePending: true })
  if (!user.mustChangePassword) redirect("/account")

  return (
    <AuthScreen title="Choose your password" intro="Only you will know it.">
      <PasswordForm username={user.username} askCurrent={false} submitLabel="Save and continue" />
      <form action={logout} className="flex justify-center">
        <Button type="submit" variant="ghost">
          Log out
        </Button>
      </form>
    </AuthScreen>
  )
}
