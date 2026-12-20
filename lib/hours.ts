import { formatTime } from "@/lib/format"

export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const
export type Day = (typeof DAYS)[number]

export const DAY_LABEL: Record<Day, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
}

/** "HH:MM" 24h. Close must be later than open on the same day (no overnight hours). */
export type DayHours = { open: string; close: string } | null
export type Hours = Record<Day, DayHours>

export type OpenStatus = {
  open: boolean
  /** e.g. "Open now · until 9pm", "Opens today at 8am", "Opens tomorrow at 10am", "Opens Monday at 8am" */
  label: string
  today: Day
}

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number)
  return h * 60 + (m ?? 0)
}

/** Weekday and minutes-since-midnight of `now` in the shop's timezone (independent of the visitor's clock zone). */
export function zonedNow(now: Date, timeZone: string): { day: Day; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ""
  const day = get("weekday").toLowerCase().slice(0, 3) as Day
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) }
}

export function getOpenStatus(now: Date, hours: Hours, timeZone = "Africa/Nairobi"): OpenStatus {
  const { day, minutes } = zonedNow(now, timeZone)
  const todayHours = hours[day]

  if (todayHours) {
    const open = toMinutes(todayHours.open)
    const close = toMinutes(todayHours.close)
    if (minutes >= open && minutes < close) {
      return { open: true, label: `Open now · until ${formatTime(todayHours.close)}`, today: day }
    }
    if (minutes < open) {
      return { open: false, label: `Opens today at ${formatTime(todayHours.open)}`, today: day }
    }
  }

  // Closed for the rest of today: find the next open day (up to a week ahead).
  const start = DAYS.indexOf(day)
  for (let i = 1; i <= 7; i++) {
    const next = DAYS[(start + i) % 7]
    const h = hours[next]
    if (h) {
      const when = i === 1 ? "tomorrow" : DAY_LABEL[next]
      return { open: false, label: `Opens ${when} at ${formatTime(h.open)}`, today: day }
    }
  }
  return { open: false, label: "Closed", today: day }
}
