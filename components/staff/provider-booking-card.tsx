import { CheckIcon, PhoneIcon, Undo2Icon } from "lucide-react"
import { cn } from "cn"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatDateKey } from "@/lib/booking"
import { formatPhone, formatTime } from "@/lib/format"
import type { ProviderAction, ProviderBooking } from "@/lib/provider-bookings"

const finished = {
  done: { text: "Done", variant: "secondary" },
  no_show: { text: "No-show", variant: "outline" },
  cancelled: { text: "Cancelled", variant: "destructive" },
} as const

type Props = {
  booking: ProviderBooking
  today: string
  general: boolean
  isNext: boolean
  onAct: (action: ProviderAction) => void
}

export function ProviderBookingCard({ booking: b, today, general, isNext, onAct }: Props) {
  const open = b.status === "booked"
  // Same limits as the server (lib/provider-bookings.ts), so no button is shown that would be refused.
  const canMark = open && !general && b.dateKey <= today
  const canGiveBack = open && !general && b.taken && b.dateKey >= today
  const undoable = b.status === "done" || b.status === "no_show"

  return (
    <article className="flex flex-col gap-4 rounded-3xl border bg-card p-5">
      <div className="flex items-start gap-4">
        <div className={cn("flex min-w-0 flex-1 flex-col gap-1", !open && "text-muted-foreground")}>
          {b.dateKey < today && <p className="type-caption text-muted-foreground">{formatDateKey(b.dateKey)}</p>}
          <h3 className="type-title wrap-break-word">
            <span className="tabular-nums">{formatTime(b.time)}</span> · {b.clientName}
          </h3>
          <p className="type-body">{b.serviceName}</p>
          {b.note && <p className="type-body wrap-break-word text-muted-foreground">“{b.note}”</p>}
          <p className="type-caption text-muted-foreground">
            {b.reference}
            {b.taken && " · From General"}
          </p>
        </div>
        {b.status !== "booked" && <Badge variant={finished[b.status].variant}>{finished[b.status].text}</Badge>}
      </div>

      {general && (
        <Button variant="secondary" onClick={() => onAct("take")} aria-label={`Take ${b.clientName}, ${formatTime(b.time)}`}>
          Take
        </Button>
      )}
      {open && !general && (
        <div className="flex flex-wrap gap-2">
          {canMark && (
            <Button variant={isNext ? "default" : "secondary"} className="flex-1 px-3" onClick={() => onAct("done")}>
              <CheckIcon data-icon="inline-start" />
              Done
            </Button>
          )}
          {b.phone && (
            <Button
              variant="outline"
              className="flex-1 px-3"
              nativeButton={false}
              render={<a href={`tel:${b.phone}`} aria-label={`Call ${b.clientName}, ${formatPhone(b.phone)}`} />}
            >
              <PhoneIcon data-icon="inline-start" />
              Call
            </Button>
          )}
          {canMark && b.started && (
            <Button variant="outline" className="flex-1 px-3" onClick={() => onAct("no_show")}>
              No-show
            </Button>
          )}
          {canGiveBack && (
            <Button variant="ghost" className="flex-1 px-3" onClick={() => onAct("give_back")}>
              Give back
            </Button>
          )}
        </div>
      )}
      {undoable && (
        <Button variant="ghost" className="-ml-3 self-start" onClick={() => onAct("reopen")}>
          <Undo2Icon data-icon="inline-start" />
          Undo
        </Button>
      )}
    </article>
  )
}
