// Client bookings against the real database (`pnpm test:db`). Rolled back, except the two parallel tests, which need
// separate connections and delete their own rows. Every test uses its own day, far ahead, so none wait for each other.
import { randomBytes, randomUUID } from "node:crypto"
import { and, eq, gte, inArray, lt } from "drizzle-orm"
import { afterAll, describe, expect, it } from "vitest"

import { cancelByToken, createBooking, getBookingByToken, getFreeTimes, type BookingInput } from "@/lib/bookings"
import { isOpenForBooking } from "@/lib/data/team"
import { hashKey } from "@/lib/rate-limit"
import { appUser, auditLog, booking, provider, rateLimit } from "./schema"
import { db, pool, rolledBack, type Tx } from "./test-utils"

afterAll(() => pool.end())

// A Monday per test, a week apart. `now` is that morning, long before anyone books for real.
let week = 0
function newDay() {
  const day = new Date(Date.UTC(2090, 0, 2 + 7 * week++))
  return { dateKey: day.toISOString().slice(0, 10), now: new Date(day.getTime() + 4 * 3_600_000) } // 7am in Nairobi
}
const newPhone = () => `07${String(randomBytes(4).readUInt32BE() % 1e8).padStart(8, "0")}`
const input = (dateKey: string, extra: Partial<BookingInput> = {}): BookingInput => ({
  serviceId: "haircut",
  person: "any",
  dateKey,
  time: "10:00",
  name: "Test Client",
  phone: newPhone(),
  note: "",
  requestId: randomBytes(16).toString("hex"),
  trap: "",
  ...extra,
})
async function setup(tx: Tx) {
  const slug = `t-${randomUUID()}`
  const [person] = await tx.insert(provider).values({ slug, displayName: "Test" }).returning()
  const { dateKey, now } = newDay()
  const o = { address: slug, db: tx, now }
  const book = (extra?: Partial<BookingInput>) => createBooking(input(dateKey, extra), o)
  const free = (who = slug) => getFreeTimes({ serviceId: "haircut", person: who, dateKey }, o)
  return { slug, person, dateKey, o, book, free }
}
const taken = { ok: false, reason: "taken" }
const refused = { ok: false, reason: "refused" }

describe.concurrent("booking", () => {
  it("saves a Personal booking, which takes that exact time and nothing more", () =>
    rolledBack(async (tx) => {
      const { slug, person, book, free } = await setup(tx)
      const result = await book({ person: slug, name: "  Brian \n K ", note: " Low fade " })
      if (!result.ok) throw new Error(result.reason)
      expect(result.booking).toMatchObject({ personName: "Test", time: "10:00", clientName: "Brian K", status: "booked", upcoming: true })
      expect(result.booking.reference).toMatch(/^AK-[2-9A-HJKMNP-Z]{5}$/)
      const [row] = await tx.select().from(booking).where(eq(booking.reference, result.booking.reference))
      expect(row).toMatchObject({ providerId: person.id, note: "Low fade" })
      expect(JSON.stringify(row)).not.toContain(result.token)

      const times = await free()
      expect(times).not.toContain("10:00")
      expect(times).toContain("10:30") // a 45 minute cut doesn't block it
      expect(await book({ person: slug })).toEqual(taken)
      expect(await book({ person: slug, time: "10:30" })).toMatchObject({ ok: true })
    }))

  it("gives the same booking back when the same request is sent twice", () =>
    rolledBack(async (tx) => {
      const { o, dateKey } = await setup(tx)
      const same = input(dateKey)
      const first = await createBooking(same, o)
      expect(first).toMatchObject({ ok: true, booking: { personName: null } })
      expect(await createBooking(same, o)).toEqual(first)
    }))

  it("opens and cancels with the private link only, and frees the time", () =>
    rolledBack(async (tx) => {
      const { slug, o, book, free } = await setup(tx)
      const result = await book({ person: slug })
      if (!result.ok) throw new Error(result.reason)
      expect(await getBookingByToken(result.token, o)).toMatchObject({ reference: result.booking.reference })
      for (const wrong of ["", result.booking.reference, "x".repeat(43), `${result.token}x`]) {
        expect(await getBookingByToken(wrong, o)).toBeNull()
        expect(await cancelByToken(wrong, o)).toBe(false)
      }
      const afterwards = { ...o, now: new Date(o.now.getTime() + 24 * 3_600_000) }
      expect(await cancelByToken(result.token, afterwards)).toBe(false)
      expect(await cancelByToken(result.token, o)).toBe(true)
      expect(await cancelByToken(result.token, o)).toBe(true)
      expect(await free()).toContain("10:00")
    }))

  it("allows 3 upcoming bookings per phone, and doesn't say why the 4th is refused", () =>
    rolledBack(async (tx) => {
      const { book } = await setup(tx)
      const phone = newPhone()
      for (const time of ["10:00", "11:00", "12:00"]) expect(await book({ phone, time })).toMatchObject({ ok: true })
      expect(await book({ phone, time: "13:00" })).toEqual(refused)
      expect(await book({ trap: "bot" })).toEqual(refused)
    }))

  it("refuses times the shop doesn't offer", () =>
    rolledBack(async (tx) => {
      const { book } = await setup(tx)
      for (const time of ["03:00", "10:07", "23:30"]) expect(await book({ time }), time).toEqual(taken)
      expect(await book({ dateKey: "2020-01-06" })).toEqual(taken)
    }))

  it("refuses nonsense, and people or services that aren't offered", () =>
    rolledBack(async (tx) => {
      const { slug, dateKey, o, book } = await setup(tx)
      const invalid = { ok: false, reason: "invalid" }
      const malformed = [{ dateKey: "2099-13-45" }, { time: "25:00" }, { name: "x" }, { phone: "12" }, { note: "x".repeat(201) }, { requestId: "1" }]
      for (const bad of malformed) expect(await book(bad), JSON.stringify(bad)).toEqual(invalid)
      expect(await createBooking(null, o)).toEqual(invalid)
      expect(await book({ serviceId: "nothing" })).toEqual(invalid)
      expect(await book({ person: "nobody" })).toEqual(invalid)
      // Someone taken off the site can't be booked by name.
      await tx.update(provider).set({ isBookable: false }).where(eq(provider.slug, slug))
      expect(await createBooking(input(dateKey, { person: slug }), o)).toEqual(invalid)
    }))
})

describe("at the same moment", () => {
  async function cleanUp(dateKey: string, address: string, phones: string[]) {
    const from = new Date(`${dateKey}T00:00:00+03:00`)
    const mine = and(gte(booking.startsAt, from), lt(booking.startsAt, new Date(from.getTime() + 86_400_000)), eq(booking.clientName, "Test Client"))
    const ids = (await db.delete(booking).where(mine).returning({ id: booking.id })).map((r) => r.id)
    if (ids.length) await db.delete(auditLog).where(inArray(auditLog.targetId, ids))
    const keys = [hashKey("booking", address), ...phones.map((p) => hashKey("booking-phone", `+254${p.slice(1)}`))]
    await db.delete(rateLimit).where(inArray(rateLimit.key, keys))
  }

  it("two clients choosing the same person and time: exactly one gets it", async () => {
    const { dateKey, now } = newDay()
    const address = randomUUID()
    const [someone] = await db
      .select({ slug: provider.slug })
      .from(provider)
      .leftJoin(appUser, eq(appUser.id, provider.userId))
      .where(isOpenForBooking)
      .limit(1)
    const inputs = [1, 2].map(() => input(dateKey, { person: someone.slug }))
    try {
      const results = await Promise.all(inputs.map((i) => createBooking(i, { address, now })))
      expect(results.filter((r) => r.ok)).toHaveLength(1)
      expect(results.find((r) => !r.ok)).toEqual(taken)
    } finally {
      await cleanUp(dateKey, address, inputs.map((i) => i.phone))
    }
  })

  it("two General clients and one place left: exactly one gets it", async () => {
    const { dateKey, now } = newDay()
    const address = randomUUID()
    const people = await db.select({ id: provider.id }).from(provider).leftJoin(appUser, eq(appUser.id, provider.userId)).where(isOpenForBooking)
    const inputs = [1, 2].map(() => input(dateKey))
    const startsAt = new Date(`${dateKey}T10:00:00+03:00`)
    try {
      await db.insert(booking).values(
        people.slice(1).map(() => ({
          reference: `T-${randomUUID()}`,
          serviceId: "haircut",
          serviceName: "Haircut",
          durationMin: 45,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 45 * 60_000),
          clientName: "Test Client",
          clientPhone: "+254700000000",
        }))
      )
      const results = await Promise.all(inputs.map((i) => createBooking(i, { address, now })))
      expect(results.filter((r) => r.ok)).toHaveLength(1)
      expect(results.find((r) => !r.ok)).toEqual(taken)
    } finally {
      await cleanUp(dateKey, address, inputs.map((i) => i.phone))
    }
  })
})
