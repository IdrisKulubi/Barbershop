import { formatDateKey } from "@/lib/booking"
import type { BookingView } from "@/lib/bookings"
import { bookedCopy, bookingCopy } from "@/lib/content"
import { formatPrice, formatTime } from "@/lib/format"

/** A client's booking in full. Used right after booking and on their private page. */
export function BookingDetails({ booking: b }: { booking: BookingView }) {
  const rows = [
    [bookedCopy.reference, <strong key="r" className="font-medium">{b.reference}</strong>],
    ["When", `${formatDateKey(b.dateKey)}, about ${formatTime(b.time)}`],
    ["Service", <>{b.serviceName} · <span className="text-brand">{formatPrice(b.priceKsh ?? undefined)}</span></>],
    ["With", b.personName ?? bookingCopy.anyBarber],
    ["Name", b.clientName],
  ] as const
  return (
    <dl className="type-body grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-3xl border p-5">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 wrap-break-word">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
