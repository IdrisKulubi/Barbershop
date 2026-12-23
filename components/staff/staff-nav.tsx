"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { CalendarIcon, ChartColumnIcon, ScissorsIcon, UsersIcon } from "lucide-react"
import { cn } from "cn"

import { PendingIcon } from "@/components/staff/pending-icon"

const adminTabs = [
  { href: "/admin", label: "Today", icon: ChartColumnIcon },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarIcon },
  { href: "/admin/services", label: "Services", icon: ScissorsIcon },
  { href: "/admin/people", label: "People", icon: UsersIcon },
]

/** The admin's places. A bar at the bottom on phones (thumb reach), links in the header from md. */
export function StaffNav({ placement }: { placement: "header" | "bottom" }) {
  const pathname = usePathname()
  // The longest match wins, so /admin/people doesn't also light up /admin.
  const current = adminTabs.findLast((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))?.href
  const bottom = placement === "bottom"

  return (
    <nav
      aria-label="Admin"
      className={cn(
        bottom
          ? "fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
          : "hidden items-center gap-1 md:flex"
      )}
    >
      {adminTabs.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? "page" : undefined}
          className={cn(
            "flex items-center justify-center text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 active:text-foreground aria-[current=page]:text-foreground",
            bottom ? "h-16 flex-col gap-1" : "h-11 rounded-4xl px-4 aria-[current=page]:bg-muted"
          )}
        >
          {bottom && (
            <PendingIcon className="size-5">
              <Icon className="size-5" aria-hidden />
            </PendingIcon>
          )}
          {label}
        </Link>
      ))}
    </nav>
  )
}
