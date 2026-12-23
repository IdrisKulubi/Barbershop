// How the provider's lists are grouped, and what a tap changes on screen before the server answers. Pure: tested.

import { addDays, formatDateKey } from "@/lib/booking"
import type { ProviderAction, ProviderBooking, ProviderBookings } from "@/lib/provider-bookings"

export type DayGroup = { key: string; title: string; bookings: ProviderBooking[] }

/** Today first, then earlier ones nobody marked, then day by day. On each day, what's still to do comes before what's finished. */
export function groupByDay(bookings: ProviderBooking[], today: string): DayGroup[] {
  const groups = new Map<string, ProviderBooking[]>()
  for (const b of bookings) {
    const key = b.dateKey < today ? "earlier" : b.dateKey
    groups.set(key, [...(groups.get(key) ?? []), b])
  }
  const title = (key: string) =>
    key === "earlier" ? "Not marked yet" : key === today ? "Today" : key === addDays(today, 1) ? "Tomorrow" : formatDateKey(key)
  const place = (key: string) => (key === today ? "0" : key === "earlier" ? "1" : key)
  const order = (b: ProviderBooking) => `${b.status === "booked" ? 0 : 1}${b.dateKey}${b.time}`
  return [...groups]
    .sort(([a], [b]) => place(a).localeCompare(place(b)))
    .map(([key, list]) => ({ key, title: title(key), bookings: list.toSorted((a, b) => order(a).localeCompare(order(b))) }))
}

export const openCount = (bookings: ProviderBooking[]) => bookings.filter((b) => b.status === "booked").length

/** The screen right after a tap. The server's answer replaces it. */
export function applyChange(lists: ProviderBookings, { id, action }: { id: string; action: ProviderAction }): ProviderBookings {
  const all = [...lists.general, ...lists.personal]
  const target = all.find((b) => b.id === id)
  if (!target) return lists
  const move = (from: ProviderBooking[], to: ProviderBooking[], changes: Partial<ProviderBooking>) => ({
    from: from.filter((b) => b.id !== id),
    to: [...to.filter((b) => b.id !== id), { ...target, ...changes }],
  })
  if (action === "take") {
    const { from, to } = move(lists.general, lists.personal, { taken: true })
    return { ...lists, general: from, personal: to }
  }
  if (action === "give_back") {
    const { from, to } = move(lists.personal, lists.general, { taken: false, phone: null })
    return { ...lists, general: to, personal: from }
  }
  const status = action === "reopen" ? "booked" : action
  return { ...lists, personal: lists.personal.map((b) => (b.id === id ? { ...b, status } : b)) }
}
