import type { Metadata } from "next"
import Link from "next/link"
import { ChartColumnIcon, CircleAlertIcon, PlusIcon } from "lucide-react"

import { BookingRows } from "@/components/staff/admin-booking-row"
import { BarList, ColumnChart } from "@/components/staff/charts"
import { DashboardRange } from "@/components/staff/dashboard-range"
import { PendingIcon } from "@/components/staff/pending-icon"
import { StaffHeader } from "@/components/staff/staff-header"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { countProblems, listNext } from "@/lib/admin-bookings"
import { requireRole } from "@/lib/auth/session"
import { formatDateKey } from "@/lib/booking"
import { getStats, type DashboardStats } from "@/lib/data/stats"
import { formatKsh, formatTime } from "@/lib/format"
import { RANGES, type Range } from "@/lib/stats"

export const metadata: Metadata = { title: "The shop today" }

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ range?: string | string[] }> }) {
  const user = await requireRole("admin")
  const asked = (await searchParams).range
  const range: Range = typeof asked === "string" && Object.hasOwn(RANGES, asked) ? (asked as Range) : "7d"
  const [today, next, problems, chosen] = await Promise.all([
    getStats("today"),
    listNext(),
    countProblems(),
    range === "today" ? null : getStats(range),
  ])

  return (
    <>
      <StaffHeader user={user} />
      <main id="main" tabIndex={-1} className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-5 py-8 pb-28 md:py-12">
        <section aria-labelledby="today-title" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-2">
              <h1 id="today-title" className="type-headline">
                The shop today
              </h1>
              <p className="type-body text-muted-foreground">
                {today.total === 0
                  ? "No bookings today."
                  : `${count(today.total, "booking")}: ${today.done} done, ${today.open} open${today.noShow ? `, ${count(today.noShow, "no-show")}` : ""}.`}
              </p>
            </div>
            <Button nativeButton={false} render={<Link href="/admin/bookings/new" />}>
              <PendingIcon>
                <PlusIcon data-icon="inline-start" />
              </PendingIcon>
              Add booking
            </Button>
          </div>

          {problems.stranded > 0 && (
            <Problem href="/admin/people">
              {count(problems.stranded, "booking")} {problems.stranded === 1 ? "is" : "are"} with someone who&apos;s switched off. Open
              that person to move {problems.stranded === 1 ? "it" : "them"}.
            </Problem>
          )}
          {problems.unmarked > 0 && (
            <Problem href="/admin/bookings?when=unmarked">
              {count(problems.unmarked, "earlier booking")} {problems.unmarked === 1 ? "isn't" : "aren't"} marked done or no-show yet.
            </Problem>
          )}

          {next.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="type-title">Up next</h2>
              <BookingRows bookings={next} />
            </div>
          )}
          {today.total > 0 && (
            <Button variant="outline" nativeButton={false} className="self-start" render={<Link href="/admin/bookings?when=today" />}>
              See all of today
            </Button>
          )}
        </section>

        <DashboardRange range={range} title="Numbers">
          <Numbers stats={chosen ?? today} range={range} />
        </DashboardRange>
      </main>
    </>
  )
}

function Problem({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Alert role="status" className="items-center">
      <CircleAlertIcon className="row-span-1! translate-y-0!" />
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span className="min-w-0 flex-1 basis-64">{children}</span>
        {/* A button, not underlined text: AlertDescription underlines plain links. */}
        <Button variant="outline" nativeButton={false} className="no-underline!" render={<Link href={href} />}>
          Sort it out
        </Button>
      </AlertDescription>
    </Alert>
  )
}

function compared(total: number, before: number, range: Range) {
  const period = range === "today" ? "yesterday" : `the ${RANGES[range]} days before`
  if (total === before) return `Same as ${period}`
  return `${Math.abs(total - before)} ${total > before ? "more" : "fewer"} than ${period}`
}

const dayTick = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" })

function Numbers({ stats: s, range }: { stats: DashboardStats; range: Range }) {
  if (s.total + s.cancelled === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ChartColumnIcon />
          </EmptyMedia>
          <EmptyTitle>No bookings in this time</EmptyTitle>
          <EmptyDescription>
            {s.before ? `There ${s.before === 1 ? "was" : "were"} ${s.before} just before it.` : "Numbers show up as clients book."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  const marked = s.done + s.noShow
  return (
    <>
      <dl className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Tile label="Bookings" value={s.total} note={compared(s.total, s.before, range)} />
        <Tile label="Done" value={s.done} note={s.open ? `${s.open} still open` : "All marked"} />
        <Tile
          label="No-show rate"
          value={s.noShowRate === null ? "None yet" : `${Math.round(s.noShowRate * 100)}%`}
          note={marked ? `${s.noShow} of ${marked} marked` : "Shows once bookings are marked"}
        />
        <Tile label="Cancelled" value={s.cancelled} note="Not in the other numbers" />
        {s.revenue && (
          <Tile
            wide
            label="Revenue, estimated"
            value={formatKsh(s.revenue.ksh)}
            note={`From bookings marked done${s.revenue.unpriced ? `. ${s.revenue.unpriced} of them had no price yet` : ""}`}
          />
        )}
      </dl>
      {s.total > 0 && (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {range !== "today" && (
            <ColumnChart
              title="Bookings by day"
              unit="day"
              columns={s.byDay.map((b) => {
                const date = new Date(`${b.label}T00:00:00Z`)
                return { ...b, name: formatDateKey(b.label), tick: (range === "7d" ? weekday : dayTick).format(date) }
              })}
            />
          )}
          <ColumnChart
            title="Busiest hours"
            unit="hour"
            columns={s.byHour.map((b) => {
              const hour = Number(b.label.slice(0, 2))
              const start = formatTime(b.label)
              return { ...b, tick: start, name: `${start} to ${formatTime(`${(hour + 1) % 24}:00`)}` }
            })}
          />
          <BarList title="By person" bars={s.byPerson} />
          {/* Stacked, so the short one never leaves a hole beside it. */}
          <div className="flex min-w-0 flex-col gap-4">
            <BarList title="By service" bars={s.byService} />
            <BarList title="How clients booked" bars={s.byChoice} />
          </div>
        </div>
      )}
    </>
  )
}

function Tile({ label, value, note, wide }: { label: string; value: string | number; note: string; wide?: boolean }) {
  return (
    <div className={`flex flex-col gap-1 rounded-4xl border bg-card p-5 ${wide ? "col-span-2 md:col-span-4" : ""}`}>
      <dt className="type-caption text-muted-foreground">{label}</dt>
      <dd className="flex flex-col gap-1">
        <span className="text-3xl font-semibold tracking-tight">{value}</span>
        <span className="type-caption text-muted-foreground">{note}</span>
      </dd>
    </div>
  )
}
