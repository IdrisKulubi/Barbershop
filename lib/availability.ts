// Which times a client can still pick. Pure, so it's tested in availability.test.ts.
// Times are rough: a booking takes its start time only, not the minutes after it.

/** One active booking. `providerId` is null for a General one. */
export type Taken = { time: string; providerId: string | null }

/**
 * - A named person: free unless they already have someone at that exact time.
 * - Everyone together: never more bookings at one time than there are people, so a General client always has someone.
 */
export function freeTimes(times: string[], taken: Taken[], openIds: ReadonlySet<string>, wanted: string | null): string[] {
  if (wanted !== null && !openIds.has(wanted)) return []
  return times.filter((time) => {
    // Someone switched off no longer counts, for or against.
    const then = taken.filter((t) => t.time === time && (t.providerId === null || openIds.has(t.providerId)))
    return then.length < openIds.size && !(wanted !== null && then.some((t) => t.providerId === wanted))
  })
}

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))

/** The free times closest to one that's gone, earliest first. */
export function nearestTimes(free: string[], wanted: string, count = 3): string[] {
  const distance = (t: string) => Math.abs(minutes(t) - minutes(wanted))
  return [...free].sort((a, b) => distance(a) - distance(b) || a.localeCompare(b)).slice(0, count).sort()
}
