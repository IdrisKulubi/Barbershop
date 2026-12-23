import Link from "next/link"
import { ChevronRightIcon } from "lucide-react"
import { cn } from "cn"

import { PendingIcon } from "@/components/staff/pending-icon"
import { Badge } from "@/components/ui/badge"
import type { AdminBooking } from "@/lib/admin-bookings"
import { formatTime } from "@/lib/format"

const badges = {
  done: { text: "Done", variant: "secondary" },
  no_show: { text: "No-show", variant: "outline" },
  cancelled: { text: "Cancelled", variant: "destructive" },
} as const

export function StatusBadge({ status }: { status: AdminBooking["status"] }) {
  return status === "booked" ? null : <Badge variant={badges[status].variant}>{badges[status].text}</Badge>
}

export function BookingRows({ bookings }: { bookings: AdminBooking[] }) {
  return (
    <ul className="flex flex-col divide-y rounded-4xl border bg-card">
      {bookings.map((b) => (
        <li key={b.id} className="first:*:rounded-t-4xl last:*:rounded-b-4xl">
          <Link
            href={`/admin/bookings/${b.id}`}
            className="flex min-h-20 items-center gap-4 px-5 py-3 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 active:bg-muted"
          >
            <span className={cn("flex min-w-0 flex-1 flex-col gap-0.5", b.status !== "booked" && "text-muted-foreground")}>
              <span className="type-body font-medium wrap-break-word">
                <span className="tabular-nums">{formatTime(b.time)}</span> · {b.clientName}
              </span>
              <span className="type-caption text-muted-foreground">
                {b.serviceName} · {b.personName ?? "General"}
              </span>
            </span>
            <StatusBadge status={b.status} />
            <PendingIcon className="size-5 shrink-0">
              <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </PendingIcon>
          </Link>
        </li>
      ))}
    </ul>
  )
}
