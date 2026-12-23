// The admin's booking filters, shared by the server (lib/admin-bookings.ts checks them again) and the browser.

export const WHENS = ["upcoming", "today", "unmarked", "past", "all"] as const
export const STATUS_FILTERS = ["all", "booked", "done", "no_show", "cancelled"] as const

export type UrlFilters = { when: (typeof WHENS)[number]; person: string; status: (typeof STATUS_FILTERS)[number] }

const pick = <T extends string>(options: readonly T[], value: string | null | undefined, fallback: T) =>
  options.find((o) => o === value) ?? fallback

const PERSON = /^([0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}|general)$/

/** From the page address. The search text is never in there: it's a client's name or number. */
export const readFilters = (get: (name: string) => string | null | undefined): UrlFilters => {
  const person = get("person") ?? ""
  return {
    when: pick(WHENS, get("when"), "upcoming"),
    person: PERSON.test(person) ? person : "all",
    status: pick(STATUS_FILTERS, get("status"), "all"),
  }
}

export function filtersToSearch({ when, person, status }: UrlFilters): string {
  const params = new URLSearchParams()
  if (when !== "upcoming") params.set("when", when)
  if (person !== "all") params.set("person", person)
  if (status !== "all") params.set("status", status)
  return params.size ? `?${params}` : ""
}
