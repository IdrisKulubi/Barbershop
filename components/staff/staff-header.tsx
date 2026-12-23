import Image from "next/image"
import Link from "next/link"
import { UserIcon } from "lucide-react"

import { StaffNav } from "@/components/staff/staff-nav"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { homeForRole } from "@/lib/auth/credentials"
import type { CurrentUser } from "@/lib/auth/session"

export function StaffHeader({ user }: { user: CurrentUser }) {
  const isAdmin = user.role === "admin"
  return (
    <>
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="page-container flex h-16 items-center justify-between gap-4">
          <Link href={homeForRole(user.role)} className="flex min-h-11 items-center gap-3 font-semibold tracking-tight">
            <Image src="/logo.png" alt="" width={40} height={40} className="size-10 rounded-full" />
            Alpha King
          </Link>
          {isAdmin && <StaffNav placement="header" />}
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button variant="ghost" size="icon" nativeButton={false} aria-label="Your account" render={<Link href="/account" />}>
              <UserIcon />
            </Button>
          </div>
        </div>
      </header>
      {/* Outside the header: its blur would trap a fixed bar inside it. */}
      {isAdmin && <StaffNav placement="bottom" />}
    </>
  )
}
