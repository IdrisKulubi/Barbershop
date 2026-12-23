"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { CalendarIcon, SearchIcon } from "lucide-react"
import { cn } from "cn"

import { BookingRows } from "@/components/staff/admin-booking-row"
import { ChoiceSelect, type Choice } from "@/components/staff/form-bits"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { findBookings } from "@/lib/actions/admin"
import type { AdminBooking, FoundBookings } from "@/lib/admin-bookings"
import { filtersToSearch, readFilters, type UrlFilters } from "@/lib/booking-filters"
import { addDays, formatDateKey } from "@/lib/booking"

const WHEN: Choice[] = [
  { value: "upcoming", label: "Today and ahead" },
  { value: "today", label: "Today" },
  { value: "unmarked", label: "Not marked yet" },
  { value: "past", label: "Past days" },
  { value: "all", label: "Any day" },
]
const STATUS: Choice[] = [
  { value: "all", label: "Any status" },
  { value: "booked", label: "Booked" },
  { value: "done", label: "Done" },
  { value: "no_show", label: "No-show" },
  { value: "cancelled", label: "Cancelled" },
]

function byDay(bookings: AdminBooking[]) {
  const days = new Map<string, AdminBooking[]>()
  for (const b of bookings) days.set(b.dateKey, [...(days.get(b.dateKey) ?? []), b])
  return [...days]
}

function dayTitle(key: string, today: string) {
  if (key === today) return "Today"
  if (key === addDays(today, 1)) return "Tomorrow"
  const year = key.slice(0, 4)
  return year === today.slice(0, 4) ? formatDateKey(key) : `${formatDateKey(key)} ${year}`
}

type Props = { initial: FoundBookings; initialFilters: UrlFilters; people: Choice[] }

/** The day, person and status live in the page address, so Back returns to them. The search text never does. */
export function BookingFinder({ initial, initialFilters, people }: Props) {
  const params = useSearchParams()
  const filters = readFilters((name) => params.get(name))
  const [q, setQ] = React.useState("")
  const [retries, setRetries] = React.useState(0)
  const keyOf = (f: UrlFilters, text: string) => JSON.stringify([f.when, f.person, f.status, text.trim()])
  const key = keyOf(filters, q)
  const [shown, setShown] = React.useState({ key: keyOf(initialFilters, ""), found: initial, failed: false })
  const [loadingMore, setLoadingMore] = React.useState(false)
  const busy = shown.key !== key

  React.useEffect(() => {
    if (shown.key === key && !retries) return
    let stale = false
    const timer = setTimeout(async () => {
      const [when, person, status, text] = JSON.parse(key)
      const found = await findBookings({ when, person, status, q: text }).catch(() => null)
      if (stale) return
      setRetries(0)
      setShown((s) => ({ key, found: found ?? s.found, failed: !found }))
    }, 250)
    return () => {
      stale = true
      clearTimeout(timer)
    }
    // `shown` is only read to skip what's already there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, retries])

  const change = (part: Partial<Record<keyof UrlFilters, string>>) => {
    const search = filtersToSearch({ ...filters, ...part } as UrlFilters)
    window.history.replaceState(null, "", search || window.location.pathname)
  }
  const more = async () => {
    setLoadingMore(true)
    const page = Math.ceil(shown.found.bookings.length / 30)
    const next = await findBookings({ ...filters, q, page }).catch(() => null)
    setLoadingMore(false)
    setShown((s) => {
      if (s.key !== key) return s // the filters changed meanwhile
      if (!next) return { ...s, failed: true }
      const have = new Set(s.found.bookings.map((b) => b.id))
      return { key, failed: false, found: { ...next, bookings: [...s.found.bookings, ...next.bookings.filter((b) => !have.has(b.id))] } }
    })
  }

  const { bookings, total, today } = shown.found
  const filtered = q.trim() || filtersToSearch(filters)

  return (
    <div className="flex flex-col gap-6">
      <search className="flex flex-col gap-3">
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search by name, phone or reference"
            placeholder="Name, phone or reference"
            autoComplete="off"
            maxLength={80}
            className="pl-10 md:text-base"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <ChoiceSelect aria-label="Day" choices={WHEN} value={filters.when} onValueChange={(when) => change({ when })} className="col-span-2 w-full sm:col-span-1" />
          <ChoiceSelect aria-label="Person" choices={people} value={filters.person} onValueChange={(person) => change({ person })} className="w-full min-w-0" />
          <ChoiceSelect aria-label="Status" choices={STATUS} value={filters.status} onValueChange={(status) => change({ status })} className="w-full min-w-0" />
        </div>
      </search>

      {shown.failed && !busy && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            Couldn&apos;t load the bookings. Check your connection.
            <Button variant="outline" onClick={() => setRetries((n) => n + 1)}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <p className="type-caption flex min-h-5 items-center gap-2 text-muted-foreground" role="status">
        {busy ? (
          <>
            <Spinner className="size-4" /> Looking…
          </>
        ) : (
          `${total} ${total === 1 ? "booking" : "bookings"}`
        )}
      </p>

      <div className={cn("flex flex-col gap-8 transition-opacity", busy && "opacity-60")} aria-busy={busy}>
        {bookings.length === 0 && !shown.failed && (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarIcon />
              </EmptyMedia>
              <EmptyTitle>{filtered ? "No bookings match" : "Nothing booked yet"}</EmptyTitle>
              <EmptyDescription>
                {filtered ? "Try another day, person or status." : "New bookings show up here as clients make them."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {byDay(bookings).map(([day, list]) => (
          <section key={day} aria-labelledby={`day-${day}`} className="flex flex-col gap-3">
            <h2 id={`day-${day}`} className="type-title">
              {dayTitle(day, today)}
            </h2>
            <BookingRows bookings={list} />
          </section>
        ))}
        {shown.found.more && (
          <Button variant="outline" size="lg" disabled={loadingMore || busy} onClick={more} className="self-center">
            {loadingMore && <Spinner data-icon="inline-start" />}
            Show more
          </Button>
        )}
      </div>
    </div>
  )
}
