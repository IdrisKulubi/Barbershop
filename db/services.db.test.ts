// Prices, minutes and on/off, and the revenue that depends on them (`pnpm test:db`). Everything is rolled back.
// One at a time and in one file: they all change the same few service rows, so side by side they'd wait for each other.
import { randomUUID } from "node:crypto"
import { eq, sql } from "drizzle-orm"
import { afterAll, describe, expect, it } from "vitest"

import { getStats } from "@/lib/data/stats"
import { updateService } from "@/lib/services-admin"
import { appUser, booking, service } from "./schema"
import { pool, rolledBack, type Tx } from "./test-utils"

afterAll(() => pool.end())

async function makeAdmin(tx: Tx) {
  const username = `t-${randomUUID()}`
  const [admin] = await tx.insert(appUser).values({ username, fullName: "Test Admin", role: "admin", passwordHash: "x" }).returning()
  return admin
}

describe("services", () => {
  it("saves the price and minutes, and refuses nonsense", () =>
    rolledBack(async (tx) => {
      const admin = await makeAdmin(tx)
      const save = (price: string, minutes = "40", isActive = true) => updateService(admin.id, "haircut", { price, minutes, isActive }, tx)
      const read = async () => (await tx.select().from(service).where(eq(service.id, "haircut")))[0]
      expect(await save("KSh 1,500")).toEqual({ ok: true })
      expect(await read()).toMatchObject({ priceKsh: 1500, durationMin: 40 })
      for (const bad of ["0", "-5", "12.50", "free", "9999999"]) expect(await save(bad)).toMatchObject({ errors: { price: expect.any(String) } })
      expect(await save("500", "2")).toMatchObject({ errors: { minutes: expect.any(String) } })
      expect((await read()).priceKsh).toBe(1500)
      expect(await save("")).toEqual({ ok: true })
      expect((await read()).priceKsh).toBeNull()
      expect(await updateService(admin.id, "nope", { price: "", minutes: "30", isActive: true }, tx)).toMatchObject({ ok: false })
    }))

  it("keeps at least one service on", () =>
    rolledBack(async (tx) => {
      const admin = await makeAdmin(tx)
      await tx.update(service).set({ isActive: sql`${service.id} = 'haircut'` })
      expect(await updateService(admin.id, "haircut", { price: "", minutes: "45", isActive: false }, tx)).toMatchObject({
        errors: { form: expect.any(String) },
      })
    }))

  it("counts revenue from completed bookings only, and hides it until every service has a price", () =>
    rolledBack(async (tx) => {
      const now = new Date("2093-03-15T12:00:00+03:00")
      const statuses = ["done", "done", "booked", "no_show", "cancelled"] as const
      await tx.insert(booking).values(
        Array.from({ length: 60 }, (_, i) => {
          const startsAt = new Date(now.getTime() - i * 20 * 3_600_000)
          return {
            reference: `T-${randomUUID()}`,
            serviceId: "haircut",
            serviceName: "Haircut",
            durationMin: 45,
            startsAt,
            endsAt: new Date(startsAt.getTime() + 45 * 60_000),
            clientName: "Test Client",
            clientPhone: "+254799999952",
            status: statuses[i % 5],
            priceKsh: i % 6 === 0 ? null : 100 + i,
          }
        })
      )
      await tx.update(service).set({ priceKsh: 700, isActive: true })
      for (const [range, from] of [["today", "2093-03-15"], ["7d", "2093-03-09"], ["30d", "2093-02-14"]] as const) {
        const { rows } = await tx.execute<{ ksh: number; unpriced: number }>(sql`
          select coalesce(sum(price_ksh), 0)::int ksh, count(*) filter (where price_ksh is null)::int unpriced from booking
          where status = 'done' and (starts_at at time zone 'Africa/Nairobi')::date between ${from}::date and '2093-03-15'::date`)
        expect((await getStats(range, { db: tx, now })).revenue).toEqual(rows[0])
        if (range === "30d") expect(rows[0].ksh).toBeGreaterThan(0)
      }
      await tx.update(service).set({ priceKsh: null }).where(eq(service.id, "haircut"))
      expect((await getStats("30d", { db: tx, now })).revenue).toBeNull()
      // Switched off services don't count.
      await tx.update(service).set({ isActive: false }).where(eq(service.id, "haircut"))
      expect((await getStats("30d", { db: tx, now })).revenue).not.toBeNull()
    }))
})
