// The admin's bookings and numbers, against the real database (`pnpm test:db`). Everything is rolled back.
import { randomUUID } from "node:crypto"
import { eq, sql } from "drizzle-orm"
import { afterAll, describe, expect, it } from "vitest"

import {
  addBooking,
  changeBooking,
  countProblems,
  findBookings,
  getAdminBooking,
  listAssignable,
  moveUpcomingToGeneral,
  setBookingStatus,
  type BookingFilters,
} from "@/lib/admin-bookings"
import { getStats } from "@/lib/data/stats"
import { appUser, auditLog, booking, provider, service, type BookingStatus } from "./schema"
import { pool, rolledBack, type Tx } from "./test-utils"

afterAll(() => pool.end())

// Midday in Nairobi, long before anyone books for real.
const DAY = "2093-03-15"
const now = new Date(`${DAY}T12:00:00+03:00`)
const PHONE = "+254799999951"

type Extra = Partial<typeof booking.$inferInsert> & { at?: string; day?: string }

async function setup(tx: Tx) {
  const person = async (isActive = true) => {
    const name = `t-${randomUUID()}`
    const [user] = await tx.insert(appUser).values({ username: name, fullName: name, role: "provider", passwordHash: "x", isActive }).returning()
    const [p] = await tx.insert(provider).values({ slug: name, displayName: name, userId: user.id, isBookable: false }).returning()
    return { id: p.id, userId: user.id, name }
  }
  const username = `t-${randomUUID()}`
  const [admin] = await tx.insert(appUser).values({ username, fullName: "Test Admin", role: "admin", passwordHash: "x" }).returning()
  const make = ({ at = "14:00", day = DAY, ...extra }: Extra = {}) => {
    const startsAt = new Date(`${day}T${at}:00+03:00`)
    return {
      reference: `T-${randomUUID()}`,
      serviceId: "haircut",
      serviceName: "Haircut",
      durationMin: 45,
      startsAt,
      endsAt: new Date(startsAt.getTime() + 45 * 60_000),
      clientName: "Test Client",
      clientPhone: PHONE,
      ...extra,
    }
  }
  const put = async (extra?: Extra) => (await tx.insert(booking).values(make(extra)).returning({ id: booking.id }))[0].id
  const row = async (id: string) => (await tx.select().from(booking).where(eq(booking.id, id)))[0]
  const audits = async (id: string) => (await tx.select().from(auditLog).where(eq(auditLog.targetId, id))).map((a) => a.action)
  const opts = { db: tx, now }
  return { admin, person, make, put, row, audits, opts }
}

const wanted = { service: "haircut", person: "general", date: DAY, time: "15:10", name: "  Test   Caller ", phone: "0799 999 951", note: "" }

describe.concurrent("admin bookings", () => {
  it("adds a booking for someone who called, at any time of day", () =>
    rolledBack(async (tx) => {
      const { admin, person, row, audits, opts } = await setup(tx)
      const a = await person()
      const added = await addBooking(admin.id, { ...wanted, person: a.id }, opts)
      if (!added.ok) throw new Error(JSON.stringify(added.errors))
      expect(await row(added.id)).toMatchObject({
        providerId: a.id,
        takenAt: null,
        clientName: "Test Caller",
        clientPhone: PHONE,
        createdById: admin.id,
        startsAt: new Date(`${DAY}T15:10:00+03:00`),
      })
      expect(await audits(added.id)).toEqual(["booking_create"])

      const twice = await addBooking(admin.id, { ...wanted, person: a.id }, opts)
      expect(twice).toMatchObject({ ok: false, errors: { time: expect.any(String) } })
      // General has no such limit: whoever is free takes them.
      expect(await addBooking(admin.id, wanted, opts)).toMatchObject({ ok: true })
      expect(await addBooking(admin.id, wanted, opts)).toMatchObject({ ok: true })
    }))

  it("explains what's wrong instead of saving", () =>
    rolledBack(async (tx) => {
      const { admin, person, opts } = await setup(tx)
      const off = await person(false)
      const tryWith = async (change: object) => {
        const result = await addBooking(admin.id, { ...wanted, ...change }, opts)
        return result.ok ? "saved" : Object.keys(result.errors)
      }
      expect(await tryWith({ phone: "123" })).toEqual(["phone"])
      expect(await tryWith({ name: " " })).toEqual(["name"])
      expect(await tryWith({ date: "2093-03-14" })).toEqual(["date"])
      expect(await tryWith({ date: "2094-03-14" })).toEqual(["date"])
      expect(await tryWith({ time: "25:00" })).toEqual(["time"])
      expect(await tryWith({ service: "nope" })).toEqual(["service"])
      expect(await tryWith({ person: off.id })).toEqual(["person"])
      expect(await tryWith({ person: "someone" })).toEqual(["person"])
    }))

  it("reassigns and reschedules, and remembers whether the client chose the person", () =>
    rolledBack(async (tx) => {
      const { admin, person, put, row, audits, opts } = await setup(tx)
      const [a, b] = [await person(), await person()]
      const byName = await put({ providerId: a.id })
      const general = await put()
      const to = (who: string, date = DAY, time = "14:00") => ({ person: who, date, time })

      expect(await changeBooking(admin.id, byName, to(b.id, "2093-03-17", "09:20"), opts)).toMatchObject({ ok: true })
      expect(await row(byName)).toMatchObject({
        providerId: b.id,
        takenAt: null,
        startsAt: new Date("2093-03-17T09:20:00+03:00"),
        endsAt: new Date("2093-03-17T10:05:00+03:00"),
        updatedById: admin.id,
      })
      expect(await audits(byName)).toEqual(["booking_change"])

      await changeBooking(admin.id, general, to(a.id), opts)
      expect(await row(general)).toMatchObject({ providerId: a.id, takenAt: now })
      await changeBooking(admin.id, general, to("general"), opts)
      expect(await row(general)).toMatchObject({ providerId: null, takenAt: null })

      const busy = await put({ providerId: b.id })
      expect(await changeBooking(admin.id, general, to(b.id), opts)).toMatchObject({ errors: { time: expect.any(String) } })
      expect((await row(general)).providerId).toBeNull()
      // Finished ones stay as they are.
      await setBookingStatus(admin.id, busy, "cancelled", opts)
      expect(await changeBooking(admin.id, busy, to(a.id), opts)).toMatchObject({ errors: { form: expect.any(String) } })
      expect(await changeBooking(admin.id, randomUUID(), to(a.id), opts)).toMatchObject({ ok: false })
    }))

  it("can hand over an old booking nobody marked, but not move it to a day that has passed", () =>
    rolledBack(async (tx) => {
      const { admin, person, put, row, opts } = await setup(tx)
      const [off, b] = [await person(false), await person()]
      const old = await put({ providerId: off.id, day: "2093-03-10" })
      expect(await changeBooking(admin.id, old, { person: b.id, date: "2093-03-10", time: "14:00" }, opts)).toMatchObject({ ok: true })
      expect((await row(old)).providerId).toBe(b.id)
      expect(await changeBooking(admin.id, old, { person: b.id, date: "2093-03-11", time: "14:00" }, opts)).toMatchObject({
        errors: { date: expect.any(String) },
      })
    }))

  it("marks, cancels and reopens, with the same limits as providers", () =>
    rolledBack(async (tx) => {
      const { admin, person, put, row, audits, opts } = await setup(tx)
      const a = await person()
      const later = await put({ providerId: a.id })
      const tomorrow = await put({ providerId: a.id, day: "2093-03-16" })
      const set = async (id: string, status: BookingStatus) => (await setBookingStatus(admin.id, id, status, opts)).ok

      expect(await set(later, "no_show")).toBe(false) // hasn't started
      expect(await set(tomorrow, "done")).toBe(false)
      expect(await set(later, "done")).toBe(true)
      expect(await set(later, "cancelled")).toBe(false) // already done
      expect(await set(later, "booked")).toBe(true)
      expect(await set(tomorrow, "cancelled")).toBe(true)
      // The time went to someone else meanwhile.
      await put({ providerId: a.id, day: "2093-03-16" })
      expect(await set(tomorrow, "booked")).toBe(false)
      expect((await row(tomorrow)).status).toBe("cancelled")
      expect((await audits(later)).sort()).toEqual(["booking_done", "booking_reopen"])
    }))

  it("moves everything ahead of someone switched off to General", () =>
    rolledBack(async (tx) => {
      const { admin, person, put, row, opts } = await setup(tx)
      const [off, b] = [await person(false), await person()]
      const before = await countProblems(opts)
      const today = await put({ providerId: off.id, at: "09:00" })
      const next = await put({ providerId: off.id, day: "2093-03-20", takenAt: now })
      const past = await put({ providerId: off.id, day: "2093-03-10" })
      const done = await put({ providerId: off.id, at: "08:00", status: "done" })
      const other = await put({ providerId: b.id })
      const during = await countProblems(opts)
      expect([during.stranded - before.stranded, during.unmarked - before.unmarked]).toEqual([2, 1])

      expect(await moveUpcomingToGeneral(admin.id, off.id, opts)).toBe(2)
      for (const id of [today, next]) expect(await row(id)).toMatchObject({ providerId: null, takenAt: null })
      for (const id of [past, done]) expect((await row(id)).providerId).toBe(off.id)
      expect((await row(other)).providerId).toBe(b.id)
      expect((await countProblems(opts)).stranded).toBe(before.stranded)
      expect((await listAssignable(opts)).map((p) => p.id)).toContain(b.id)
      expect((await listAssignable(opts)).map((p) => p.id)).not.toContain(off.id)
    }))

  it("finds bookings by name, phone and reference, and by every filter", () =>
    rolledBack(async (tx) => {
      const { person, put, make, opts } = await setup(tx)
      const a = await person()
      const mine = await put({ providerId: a.id, clientName: "Zed 100%_x", clientPhone: "+254711222333" })
      const old = await put({ providerId: a.id, day: "2093-03-01" })
      const oldDone = await put({ providerId: a.id, day: "2093-03-02", status: "done" })
      const general = await put({ day: "2093-03-18" })
      const find = async (f: BookingFilters) => (await findBookings(f, opts)).bookings.map((b) => b.id)

      expect(await find({ q: "zed" })).toEqual([mine])
      expect(await find({ q: "0711 222 333" })).toEqual([mine])
      expect(await find({ q: "+254711222" })).toEqual([mine])
      expect(await find({ q: "100%_" })).toEqual([mine])
      expect(await find({ q: "T_st" })).toEqual([]) // not a wildcard
      expect(await find({ q: "'; drop table booking; --" })).toEqual([])
      expect(await find({ person: a.id, when: "all" })).toEqual([mine, oldDone, old])
      expect(await find({ person: a.id, when: "past" })).toEqual([oldDone, old])
      expect(await find({ person: a.id, when: "unmarked" })).toEqual([old])
      expect(await find({ person: a.id, when: "today" })).toEqual([mine])
      expect(await find({ person: a.id, when: "all", status: "done" })).toEqual([oldDone])
      expect(await find({ person: "general" })).toEqual([general])

      await tx.insert(booking).values(Array.from({ length: 35 }, () => make({ day: "2093-03-25", clientName: "Page Test" })))
      const [one, two] = [await findBookings({ q: "page test" }, opts), await findBookings({ q: "page test", page: 1 }, opts)]
      expect([one.total, one.bookings.length, one.more, two.bookings.length, two.more]).toEqual([35, 30, true, 5, false])
      expect(new Set([...one.bookings, ...two.bookings].map((b) => b.id)).size).toBe(35)

      expect(await getAdminBooking(mine, opts)).toMatchObject({ personName: a.name, canMark: true, started: false })
      expect(await getAdminBooking("nope", opts)).toBeNull()
    }))
})

describe.concurrent("statistics", () => {
  it.each([
    ["today", "2093-03-15", "2093-03-14"],
    ["7d", "2093-03-09", "2093-03-02"],
    ["30d", "2093-02-14", "2093-01-15"],
  ] as const)("%s: every number matches a direct query", (range, from, before) =>
    rolledBack(async (tx) => {
      const { person, make } = await setup(tx)
      const people = [await person(), await person(), await person(false)]
      const services = await tx.select().from(service)
      const statuses: BookingStatus[] = ["booked", "done", "done", "no_show", "cancelled"]
      // 75 days around today, incl. the first and last minute of the shop's day, which are other days in UTC.
      const rows = Array.from({ length: 300 }, (_, i) => {
        const s = services[i % services.length]
        const day = new Date(Date.UTC(2093, 0, 8 + (i % 75))).toISOString().slice(0, 10)
        const at = i % 11 === 0 ? "00:00" : i % 13 === 0 ? "23:59" : `${String(8 + (i % 12)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`
        const who = i % 4 === 3 ? null : people[i % 3].id
        return make({
          day,
          at,
          serviceId: s.id,
          serviceName: s.name,
          providerId: who,
          takenAt: who && i % 5 < 2 ? now : null,
          status: statuses[(i * 7) % 5],
          priceKsh: i % 6 === 0 ? null : 100 + i,
        })
      })
      await tx.insert(booking).values(rows).onConflictDoNothing()

      const stats = await getStats(range, { db: tx, now })

      const local = sql`(b.starts_at at time zone 'Africa/Nairobi')`
      const inRange = sql`${local}::date between ${from}::date and ${DAY}::date`
      const one = async (what: ReturnType<typeof sql>, where = inRange) =>
        Number((await tx.execute<{ n: string }>(sql`select ${what} n from booking b where ${where}`)).rows[0].n)
      const kept = sql`b.status <> 'cancelled'`
      const grouped = async (by: ReturnType<typeof sql>) => {
        const { rows } = await tx.execute<{ label: string; value: number }>(
          sql`select ${by} label, count(*)::int value from booking b left join provider p on p.id = b.provider_id where ${inRange} and ${kept} group by 1`
        )
        return Object.fromEntries(rows.map((r) => [r.label, r.value]))
      }
      const bars = (list: { label: string; value: number }[]) => Object.fromEntries(list.filter((b) => b.value).map((b) => [b.label, b.value]))

      expect(stats.total).toBe(await one(sql`count(*) filter (where ${kept})`))
      expect(stats.total).toBeGreaterThan(0)
      expect(stats.done).toBe(await one(sql`count(*) filter (where b.status = 'done')`))
      expect(stats.noShow).toBe(await one(sql`count(*) filter (where b.status = 'no_show')`))
      expect(stats.cancelled).toBe(await one(sql`count(*) filter (where b.status = 'cancelled')`))
      expect(stats.open).toBe(await one(sql`count(*) filter (where b.status = 'booked')`))
      expect(stats.before).toBe(
        await one(sql`count(*) filter (where ${kept})`, sql`${local}::date >= ${before}::date and ${local}::date < ${from}::date`)
      )
      expect(bars(stats.byDay)).toEqual(await grouped(sql`to_char(${local}, 'YYYY-MM-DD')`))
      expect(bars(stats.byHour)).toEqual(await grouped(sql`to_char(${local}, 'HH24:00')`))
      expect(bars(stats.byService)).toEqual(await grouped(sql`b.service_name`))
      expect(bars(stats.byPerson)).toEqual(await grouped(sql`coalesce(p.display_name, 'Not taken yet')`))
      expect(bars(stats.byChoice)).toEqual(
        await grouped(sql`case when b.provider_id is not null and b.taken_at is null then 'Chose a person' else 'Anyone available' end`)
      )
    })
  )
})
