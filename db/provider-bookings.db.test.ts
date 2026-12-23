// What providers see and may do, against the real database (`pnpm test:db`). Rolled back, except the parallel test,
// which needs separate connections and deletes its own rows.
import { randomUUID } from "node:crypto"
import { eq, inArray } from "drizzle-orm"
import { afterAll, describe, expect, it } from "vitest"

import { changeProviderBooking, listProviderBookings, type Me, type ProviderAction } from "@/lib/provider-bookings"
import { appUser, auditLog, booking, provider } from "./schema"
import { db, pool, rolledBack, type Tx } from "./test-utils"

afterAll(() => pool.end())

// Midday in Nairobi, long before anyone books for real.
const DAY = "2091-03-05"
const now = new Date(`${DAY}T12:00:00+03:00`)
const PHONE = "+254799999931"

async function person(on: Tx | typeof db): Promise<Me & { name: string }> {
  const name = `t-${randomUUID()}`
  const [user] = await on.insert(appUser).values({ username: name, fullName: name, role: "provider", passwordHash: "x" }).returning()
  const [row] = await on.insert(provider).values({ slug: name, displayName: name, userId: user.id, isBookable: false }).returning()
  return { userId: user.id, providerId: row.id, name }
}
type Extra = Partial<typeof booking.$inferInsert> & { at?: string; day?: string }
function bookingRow({ at = "14:00", day = DAY, ...extra }: Extra = {}) {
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
async function setup(tx: Tx) {
  const [a, b] = [await person(tx), await person(tx)]
  const add = async (extra?: Extra) => (await tx.insert(booking).values(bookingRow(extra)).returning({ id: booking.id }))[0].id
  const act = (me: Me, id: string, action: ProviderAction) => changeProviderBooking(me, id, action, { db: tx, now })
  const list = (me: Me) => listProviderBookings(me, { db: tx, now })
  const row = async (id: string) => (await tx.select().from(booking).where(eq(booking.id, id)))[0]
  return { a, b, add, act, list, row }
}
const changed = { ok: false, reason: "changed" }

describe.concurrent("provider bookings", () => {
  it("shows General without the phone number, and never someone else's bookings", () =>
    rolledBack(async (tx) => {
      const { a, b, add, list } = await setup(tx)
      const general = await add()
      const mine = await add({ providerId: a.providerId })
      const theirs = await add({ providerId: b.providerId, clientPhone: "+254799999932" })
      const seen = await list(a)
      expect(seen.today).toBe(DAY)
      expect(seen.general.find((x) => x.id === general)).toMatchObject({ phone: null, time: "14:00", started: false })
      expect(JSON.stringify(seen.general)).not.toContain(PHONE)
      expect(seen.personal.map((x) => x.id)).toEqual([mine])
      expect(seen.personal[0].phone).toBe(PHONE)
      expect(JSON.stringify(seen)).not.toContain(theirs)
    }))

  it("keeps earlier bookings nobody marked, and only today's finished ones", () =>
    rolledBack(async (tx) => {
      const { a, add, list } = await setup(tx)
      const providerId = a.providerId
      const unmarked = await add({ providerId, day: "2091-03-03" })
      const doneToday = await add({ providerId, at: "09:00", status: "done" })
      const cancelledToday = await add({ providerId, at: "15:00", status: "cancelled" })
      const later = await add({ providerId, day: "2091-03-09" })
      await add({ providerId, day: "2091-03-04", status: "done" })
      await add({ providerId, day: "2091-03-09", at: "16:00", status: "cancelled" })
      await add({ providerId, day: "2091-01-05" })
      await add({ day: "2091-03-04" })
      const seen = await list(a)
      expect(seen.personal.map((x) => x.id)).toEqual([unmarked, doneToday, cancelledToday, later])
      expect(seen.general).toEqual([])
    }))

  it("takes from General and gives back, and says who was first", () =>
    rolledBack(async (tx) => {
      const { a, b, add, act, row } = await setup(tx)
      const id = await add()
      expect(await act(a, id, "take")).toEqual({ ok: true })
      expect(await act(a, id, "take")).toEqual({ ok: true })
      expect(await act(b, id, "take")).toEqual({ ok: false, reason: "taken", by: a.name })
      expect(await row(id)).toMatchObject({ providerId: a.providerId, updatedById: a.userId })
      expect(await act(a, id, "give_back")).toEqual({ ok: true })
      expect(await row(id)).toMatchObject({ providerId: null, takenAt: null })
      expect(await act(b, id, "take")).toEqual({ ok: true })
      const log = await tx.select({ action: auditLog.action }).from(auditLog).where(eq(auditLog.targetId, id)).orderBy(auditLog.id)
      expect(log.map((l) => l.action)).toEqual(["booking_take", "booking_give_back", "booking_take"])
    }))

  it("won't take a second client at the very same time, but the next half hour is fine", () =>
    rolledBack(async (tx) => {
      const { a, add, act } = await setup(tx)
      await add({ providerId: a.providerId })
      expect(await act(a, await add(), "take")).toEqual({ ok: false, reason: "busy" })
      expect(await act(a, await add({ at: "14:30" }), "take")).toEqual({ ok: true })
    }))

  it("refuses every change to someone else's booking, without saying it exists", () =>
    rolledBack(async (tx) => {
      const { a, b, add, act, row } = await setup(tx)
      const booked = await add({ providerId: b.providerId, at: "11:00" })
      const done = await add({ providerId: b.providerId, at: "10:00", status: "done" })
      const before = [await row(booked), await row(done)]
      for (const action of ["take", "give_back", "done", "no_show"] as const) expect(await act(a, booked, action), action).toEqual(changed)
      expect(await act(a, done, "reopen")).toEqual(changed)
      expect(await act(a, randomUUID(), "take")).toEqual(changed)
      expect([await row(booked), await row(done)]).toEqual(before)
    }))

  it("marks Done and No-show, and undoes them", () =>
    rolledBack(async (tx) => {
      const { a, add, act, row } = await setup(tx)
      const providerId = a.providerId
      const early = await add({ providerId, at: "14:00" })
      expect(await act(a, early, "no_show")).toEqual(changed) // not their time yet
      expect(await act(a, early, "done")).toEqual({ ok: true }) // came early
      expect(await act(a, early, "no_show")).toEqual(changed)
      expect(await act(a, early, "reopen")).toEqual({ ok: true })
      expect((await row(early)).status).toBe("booked")
      const late = await add({ providerId, at: "11:00" })
      expect(await act(a, late, "no_show")).toEqual({ ok: true })
    }))

  it("refuses what makes no sense: tomorrow, cancelled, or giving back a booking made by name", () =>
    rolledBack(async (tx) => {
      const { a, add, act } = await setup(tx)
      const providerId = a.providerId
      expect(await act(a, await add({ providerId, day: "2091-03-06" }), "done")).toEqual(changed)
      const cancelled = await add({ providerId, at: "10:00", status: "cancelled" })
      for (const action of ["done", "no_show", "reopen", "give_back"] as const) expect(await act(a, cancelled, action), action).toEqual(changed)
      expect(await act(a, await add({ status: "cancelled" }), "take")).toEqual(changed)
      expect(await act(a, await add({ providerId }), "give_back")).toEqual(changed)
    }))
})

it("two providers taking the same booking at the same moment: exactly one gets it", async () => {
  const people = await Promise.all([person(db), person(db)])
  const [{ id }] = await db.insert(booking).values(bookingRow()).returning({ id: booking.id })
  try {
    const results = await Promise.all(people.map((me) => changeProviderBooking(me, id, "take", { now })))
    const winner = results.findIndex((r) => r.ok)
    expect(results.filter((r) => r.ok)).toHaveLength(1)
    expect(results[1 - winner]).toEqual({ ok: false, reason: "taken", by: people[winner].name })
  } finally {
    await db.delete(booking).where(eq(booking.id, id))
    await db.delete(auditLog).where(eq(auditLog.targetId, id))
    await db.delete(provider).where(inArray(provider.id, people.map((p) => p.providerId)))
    await db.delete(appUser).where(inArray(appUser.id, people.map((p) => p.userId)))
  }
})
