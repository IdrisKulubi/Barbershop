"use client"

import * as React from "react"
import { CalendarCheckIcon, UserRoundCheckIcon, UsersIcon, WifiOffIcon } from "lucide-react"
import { toast } from "sonner"

import { ProviderBookingCard } from "@/components/staff/provider-booking-card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Toaster } from "@/components/ui/sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { changeBooking } from "@/lib/actions/provider-bookings"
import { formatTime } from "@/lib/format"
import type { ProviderAction, ProviderBooking, ProviderBookings } from "@/lib/provider-bookings"
import { applyChange, groupByDay, openCount } from "@/lib/provider-view"

const REFRESH_MS = 30_000
const TIMEOUT_MS = 15_000

/** What the message says, and the tap that undoes it. */
const saved: Record<ProviderAction, { text: (name: string) => string; undo?: ProviderAction }> = {
  take: { text: (n) => `${n} is yours`, undo: "give_back" },
  give_back: { text: (n) => `${n} is back in General`, undo: "take" },
  done: { text: (n) => `${n} marked done`, undo: "reopen" },
  no_show: { text: (n) => `${n} marked as a no-show`, undo: "reopen" },
  reopen: { text: (n) => `${n} is back on your list` },
}

export function ProviderBoard({ initial }: { initial: ProviderBookings }) {
  const [lists, setLists] = React.useState(initial)
  // Shows the change at once; when the server is done it falls back to `lists`, so a failed change undoes itself.
  const [shown, change] = React.useOptimistic(lists, applyChange)
  const [, start] = React.useTransition()
  const { stale, refresh, changing } = useFreshLists(setLists)

  function act(b: ProviderBooking, action: ProviderAction) {
    start(async () => {
      change({ id: b.id, action })
      changing()
      const outcome = await changeBooking(b.id, action).catch(() => null)
      changing()
      // Saved, but the lists couldn't be read again: keep what's on screen.
      const fresh = outcome?.bookings ?? (outcome?.result.ok ? applyChange(lists, { id: b.id, action }) : null)
      if (fresh) start(() => setLists(fresh))

      const result = outcome?.result
      if (result?.ok) {
        const { text, undo } = saved[action]
        // One message per booking: marking it again replaces the old one, so an old Undo can't linger.
        toast(text(b.clientName), {
          id: b.id,
          duration: 8000,
          action: undo && { label: "Undo", onClick: () => act(b, undo) },
        })
        return
      }
      toast.error(
        result?.reason === "taken"
          ? `Already taken by ${result.by}.`
          : result?.reason === "busy"
            ? `You already have a client at ${formatTime(b.time)}.`
            : result?.reason === "changed"
              ? "That booking has changed. Here's the latest."
              : "That didn't save. Check your connection and try again.",
        { id: b.id, action: undefined }
      )
    })
  }

  // The one brass button: whoever is next today.
  const nextId = groupByDay(shown.personal, shown.today).find((g) => g.key === shown.today)?.bookings.find((b) => b.status === "booked")?.id
  const section = (list: ProviderBooking[], general: boolean) => (
    <BookingList list={list} today={shown.today} general={general} nextId={nextId} onAct={act} />
  )

  return (
    <>
      {stale && (
        <Alert>
          <WifiOffIcon />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            We can&apos;t reach the shop&apos;s system. This list may be out of date.
            <Button variant="outline" onClick={refresh}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <Tabs defaultValue="personal" className="gap-8">
        {/* A bar in thumb reach on phones, ordinary tabs from md. */}
        <TabsList
          aria-label="Bookings"
          className="max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-40 max-md:w-full max-md:gap-2 max-md:rounded-none max-md:border-t max-md:bg-background/90 max-md:px-4 max-md:pb-[calc(env(safe-area-inset-bottom)+--spacing(2))] max-md:pt-2 max-md:backdrop-blur-md max-md:group-data-horizontal/tabs:h-auto"
        >
          <Tab value="personal" icon={UserRoundCheckIcon} label="Personal" count={openCount(shown.personal)} />
          <Tab value="general" icon={UsersIcon} label="General" count={shown.general.length} />
        </TabsList>
        <TabsContent value="personal">{section(shown.personal, false)}</TabsContent>
        <TabsContent value="general">{section(shown.general, true)}</TabsContent>
      </Tabs>
      <Toaster position="top-center" />
    </>
  )
}

/** Keeps the lists fresh: every 30 seconds while on screen, and at once when the phone is picked up again. */
function useFreshLists(setLists: (lists: ProviderBookings) => void) {
  const [stale, setStale] = React.useState(false)
  const busy = React.useRef(false)
  const changes = React.useRef(0)

  const refresh = React.useCallback(async () => {
    if (busy.current) return
    busy.current = true
    const changesBefore = changes.current
    try {
      const response = await fetch("/api/provider/bookings", { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) })
      // Logged out, or switched off by the admin: loading the page again leads to the right place.
      if (response.status === 401 || response.status === 403) return window.location.reload()
      if (!response.ok) throw new Error(String(response.status))
      const fresh = (await response.json()) as ProviderBookings
      setStale(false)
      // Asked before a tap, answered after it: too old to show.
      if (changes.current === changesBefore) setLists(fresh)
    } catch {
      setStale(true)
    } finally {
      busy.current = false
    }
  }, [setLists])

  /** Call around every change, so a refresh that was already under way can't undo it on screen. */
  const changing = React.useCallback(() => void changes.current++, [])

  React.useEffect(() => {
    const whenVisible = () => {
      if (document.visibilityState === "visible") void refresh()
    }
    const timer = setInterval(whenVisible, REFRESH_MS)
    document.addEventListener("visibilitychange", whenVisible)
    window.addEventListener("online", whenVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", whenVisible)
      window.removeEventListener("online", whenVisible)
    }
  }, [refresh])

  return { stale, refresh, changing }
}

type TabProps = { value: string; icon: React.ComponentType; label: string; count: number }

function Tab({ value, icon: Icon, label, count }: TabProps) {
  return (
    <TabsTrigger value={value} className="max-md:h-12 md:px-5">
      <Icon />
      {label}
      <Badge variant="secondary" aria-label={`${count} open`}>
        {count}
      </Badge>
    </TabsTrigger>
  )
}

type ListProps = {
  list: ProviderBooking[]
  today: string
  general: boolean
  nextId?: string
  onAct: (b: ProviderBooking, action: ProviderAction) => void
}

function BookingList({ list, today, general, nextId, onAct }: ListProps) {
  if (list.length === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarCheckIcon />
          </EmptyMedia>
          <EmptyTitle>{general ? "Nothing waiting" : "No bookings yet"}</EmptyTitle>
          <EmptyDescription>
            {general
              ? "Clients who don't mind who they get show up here. Take one and it moves to Personal."
              : "Clients who choose you show up here, and so do the ones you take from General."}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }
  return (
    <div className="flex flex-col gap-10">
      {groupByDay(list, today).map((group) => (
        <section key={group.key} aria-labelledby={`${general ? "g" : "p"}-${group.key}`} className="flex flex-col gap-4">
          <h2 id={`${general ? "g" : "p"}-${group.key}`} className="type-title">
            {group.title}
          </h2>
          <ul className="flex flex-col gap-3">
            {group.bookings.map((b) => (
              <li key={b.id}>
                <ProviderBookingCard booking={b} today={today} general={general} isNext={b.id === nextId} onAct={(a) => onAct(b, a)} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
