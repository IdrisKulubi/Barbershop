import { instantOf } from "@/lib/booking"

type CalendarBooking = {
  reference: string
  serviceName: string
  personName: string | null
  durationMin: number
  dateKey: string
  time: string
}

const stamp = (at: Date) => at.toISOString().replace(/[-:]|\.\d{3}/g, "")
const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n")
/** The format allows 75 bytes a line; longer ones continue on the next, after a space. */
function fold(line: string): string {
  const out: string[] = []
  let current = ""
  for (const char of line) {
    if (new TextEncoder().encode(current + char).length > 74) {
      out.push(current)
      current = " "
    }
    current += char
  }
  return [...out, current].join("\r\n")
}

/** An .ics file every calendar app opens, with a reminder an hour before. */
export function bookingCalendar(b: CalendarBooking, o: { shopName: string; address: string; url: string; now: Date }): string {
  const start = instantOf(b.dateKey, b.time)
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Alpha King//Booking//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${b.reference}@alphaking`,
    `DTSTAMP:${stamp(o.now)}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + b.durationMin * 60_000))}`,
    `SUMMARY:${escape(`${b.serviceName} at ${o.shopName}`)}`,
    `LOCATION:${escape(o.address)}`,
    `DESCRIPTION:${escape(`${b.personName ? `With ${b.personName}. ` : ""}Reference ${b.reference}.\nSee or cancel: ${o.url}`)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(`${b.serviceName} in an hour`)}`,
    "TRIGGER:-PT1H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n")
}
