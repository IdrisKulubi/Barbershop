import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { AuthScreen } from "@/components/staff/auth-screen"
import { LoginForm } from "@/components/staff/login-form"
import { afterLogin } from "@/lib/auth/credentials"
import { getCurrentUser } from "@/lib/auth/session"

export const metadata: Metadata = { title: "Team login" }

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams
  const user = await getCurrentUser()
  if (user) redirect(user.mustChangePassword ? "/change-password" : afterLogin(next, user.role))

  return (
    <AuthScreen title="Team login" intro="See your bookings for the day.">
      <LoginForm next={typeof next === "string" ? next : undefined} />
      <p className="type-caption text-center text-muted-foreground">
        Forgot your password? Ask the admin to reset it for you.
      </p>
    </AuthScreen>
  )
}
