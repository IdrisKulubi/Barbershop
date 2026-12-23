// Runs against the real database in POSTGRESQL_URL (`pnpm test:db`). Every test is rolled back, so nothing is kept.
import { eq } from "drizzle-orm"
import { afterAll, describe, expect, it } from "vitest"

import { booking, provider, service } from "./schema"
import { pool, rolledBack, type Tx } from "./test-utils"

type NewBooking = typeof booking.$inferInsert

/** The name of the constraint that refused the insert, or null when it went in. */
async function refusedBy(tx: Tx, values: NewBooking): Promise<string | null> {
  try {
    // A savepoint, so a refused insert doesn't end the outer transaction.
    await tx.transaction((inner) => inner.insert(booking).values(values))
    return null
  } catch (error) {
    const cause = (error as { cause?: { constraint?: string } }).cause
    if (!cause?.constraint) throw error
    return cause.constraint
  }
}

let n = 0
async function fixtures(tx: Tx) {
  const id = `test-${process.pid}-${n++}`
  await tx.insert(service).values({ id, name: "Test", category: "cuts", durationMin: 45 })
  const [a, b] = await tx
    .insert(provider)
    .values([
      { slug: `${id}-a`, displayName: "A" },
      { slug: `${id}-b`, displayName: "B" },
    ])
    .returning({ id: provider.id })
  const at = (start: string, end: string, extra: Partial<NewBooking> = {}): NewBooking => ({
    reference: `${id}-${n++}`,
    serviceId: id,
    serviceName: "Test",
    durationMin: 45,
    startsAt: new Date(`2099-01-05T${start}:00+03:00`),
    endsAt: new Date(`2099-01-05T${end}:00+03:00`),
    clientName: "Test Client",
    clientPhone: "+254700000000",
    ...extra,
  })
  return { a: a.id, b: b.id, at }
}

afterAll(() => pool.end())

describe("double bookings", () => {
  it("refuses two bookings at the same time for the same provider", () =>
    rolledBack(async (tx) => {
      const { a, at } = await fixtures(tx)
      expect(await refusedBy(tx, at("10:00", "10:45", { providerId: a }))).toBeNull()
      expect(await refusedBy(tx, at("10:00", "10:45", { providerId: a }))).toBe("booking_provider_time_uq")
    }))

  it("allows bookings that run into each other, and other providers at the same time", () =>
    rolledBack(async (tx) => {
      const { a, b, at } = await fixtures(tx)
      expect(await refusedBy(tx, at("10:00", "10:45", { providerId: a }))).toBeNull()
      expect(await refusedBy(tx, at("10:30", "11:15", { providerId: a }))).toBeNull()
      expect(await refusedBy(tx, at("10:00", "10:45", { providerId: b }))).toBeNull()
    }))

  it("lets General bookings share a time, but not once the same provider takes both", () =>
    rolledBack(async (tx) => {
      const { a, at } = await fixtures(tx)
      const [first, second] = await tx
        .insert(booking)
        .values([at("10:00", "10:45"), at("10:00", "10:45")])
        .returning({ id: booking.id })
      await tx.update(booking).set({ providerId: a }).where(eq(booking.id, first.id))
      await expect(
        tx.transaction((inner) => inner.update(booking).set({ providerId: a }).where(eq(booking.id, second.id)))
      ).rejects.toMatchObject({ cause: { constraint: "booking_provider_time_uq" } })
    }))

  it("frees the time when a booking is cancelled", () =>
    rolledBack(async (tx) => {
      const { a, at } = await fixtures(tx)
      expect(await refusedBy(tx, at("10:00", "10:45", { providerId: a, status: "cancelled" }))).toBeNull()
      expect(await refusedBy(tx, at("10:00", "10:45", { providerId: a }))).toBeNull()
    }))
})

describe("bad data", () => {
  it("is refused by the database itself", () =>
    rolledBack(async (tx) => {
      const { at } = await fixtures(tx)
      expect(await refusedBy(tx, at("11:00", "10:00"))).toBe("booking_time_ck")
      expect(await refusedBy(tx, at("10:00", "10:45", { clientPhone: "0700000000" }))).toBe("booking_phone_ck")
      expect(await refusedBy(tx, at("10:00", "10:45", { clientName: "" }))).toBe("booking_name_ck")
      expect(await refusedBy(tx, at("10:00", "10:45", { note: "x".repeat(201) }))).toBe("booking_note_ck")
    }))
})
