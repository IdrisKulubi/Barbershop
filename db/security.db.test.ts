// The attacks from BOOKING-PLAN.md, Phase 20, against the real database (`pnpm test:db`). Everything is rolled back.
// Already covered elsewhere: repeated logins (auth), another provider's bookings (provider-bookings), two at once (bookings).
import { AsyncLocalStorage } from "node:async_hooks"
import { randomBytes, randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import { afterAll, describe, expect, it, vi } from "vitest"

import { GET as cron } from "@/app/api/cron/clean-up/route"
import { getAdminBooking, setBookingStatus } from "@/lib/admin-bookings"
import { getCurrentUser, requireRole } from "@/lib/auth/session"
import { cancelByToken, createBooking, getBookingByToken, type BookingInput } from "@/lib/bookings"
import { bookingCalendar } from "@/lib/calendar"
import { cleanUp, removeClient } from "@/lib/retention"
import { appUser, auditLog, booking, provider, REMOVED_NAME } from "./schema"
import { pool, rolledBack, type Tx } from "./test-utils"

// What the signed cookie says, and the test's own transaction in place of the site's connection.
const world = vi.hoisted(() => ({ store: undefined as unknown as AsyncLocalStorage<{ tx: Tx; session: unknown }> }))
world.store = new AsyncLocalStorage()
vi.mock("@/auth", () => ({ auth: async () => world.store.getStore()!.session }))
vi.mock("@/db/drizzle", async (original) => {
  const real = await original<typeof import("./drizzle")>()
  const get = (_: object, key: string) => {
    const db = world.store.getStore()?.tx ?? real.default
    const value = Reflect.get(db, key)
    return typeof value === "function" ? value.bind(db) : value
  }
  return { ...real, default: new Proxy({}, { get }) }
})
vi.mock("next/navigation", () => ({
  redirect: (to: string) => { throw new Error(`redirect ${to}`) },
  forbidden: () => { throw new Error("forbidden") },
}))

afterAll(() => pool.end())

const now = new Date("2095-06-15T09:00:00Z")
const phone = () => `+2547${String(randomBytes(4).readUInt32BE() % 1e8).padStart(8, "0")}`

async function setup(tx: Tx) {
  const user = async (role: "admin" | "provider", extra = {}) => {
    const name = `t-${randomUUID()}`
    const [row] = await tx.insert(appUser).values({ username: name, fullName: name, role, passwordHash: "x", mustChangePassword: false, ...extra }).returning()
    return row
  }
  const as = <T>(session: unknown, fn: () => Promise<T>) => world.store.run({ tx, session }, fn)
  const put = async (startsAt: string, extra: Partial<typeof booking.$inferInsert> = {}) => {
    const start = new Date(startsAt)
    const values = { reference: `T-${randomUUID()}`, serviceId: "haircut", serviceName: "Haircut", durationMin: 45, startsAt: start, endsAt: new Date(start.getTime() + 45 * 60_000), clientName: "Test Client", clientPhone: phone(), note: "Low fade", ...extra }
    return (await tx.insert(booking).values(values).returning())[0]
  }
  const read = async (id: string) => (await tx.select().from(booking).where(eq(booking.id, id)))[0]
  return { user, as, put, read }
}

describe.concurrent("sessions and roles", () => {
  it("a session only counts while the account is on, and its version matches", () =>
    rolledBack(async (tx) => {
      const { user, as } = await setup(tx)
      const u = await user("provider")
      const off = await user("provider", { isActive: false })
      const who = (id: unknown, sessionVersion: unknown = 1) => as({ user: { id, sessionVersion, role: "admin" } }, getCurrentUser)
      expect(await who(u.id, u.sessionVersion)).toMatchObject({ id: u.id })
      expect(await who(u.id, u.sessionVersion + 1)).toBeNull()
      expect(await who(off.id, off.sessionVersion)).toBeNull()
      for (const id of [randomUUID(), "' or 1=1 --", "", undefined, null]) expect(await who(id)).toBeNull()
      expect(await as(null, getCurrentUser)).toBeNull()
    }))

  it("the role comes from the database, whatever the cookie says", () =>
    rolledBack(async (tx) => {
      const { user, as } = await setup(tx)
      const u = await user("provider")
      const cookie = { user: { id: u.id, sessionVersion: u.sessionVersion, role: "admin" } }
      await expect(as(cookie, () => requireRole("admin"))).rejects.toThrow("forbidden")
      expect(await as(cookie, () => requireRole("provider"))).toMatchObject({ role: "provider" })
      await expect(as(null, () => requireRole("admin"))).rejects.toThrow("redirect /login")
    }))

  it("a temporary password opens nothing but the change-password page", () =>
    rolledBack(async (tx) => {
      const { user, as } = await setup(tx)
      const u = await user("admin", { mustChangePassword: true })
      const cookie = { user: { id: u.id, sessionVersion: u.sessionVersion } }
      await expect(as(cookie, () => requireRole("admin"))).rejects.toThrow("redirect /change-password")
    }))
})

describe.concurrent("booking pages", () => {
  const book = async (tx: Tx, extra: Partial<BookingInput> = {}, address: string = randomUUID()) => {
    const slug = `t-${randomUUID()}`
    await tx.insert(provider).values({ slug, displayName: "Test" })
    // A Wednesday: the shop is open.
    const input = { serviceId: "haircut", person: slug, dateKey: "2095-06-15", time: "15:00", name: "Test Client", phone: phone(), note: "", requestId: randomBytes(16).toString("hex"), trap: "", ...extra }
    return createBooking(input, { address, db: tx, now })
  }

  it("a reference, an id or a changed link never opens or cancels a booking", () =>
    rolledBack(async (tx) => {
      const { read } = await setup(tx)
      const made = await book(tx)
      if (!made.ok) throw new Error(JSON.stringify(made))
      const [row] = await tx.select().from(booking).where(eq(booking.reference, made.booking.reference))
      const last = made.token.at(-1) === "A" ? "Q" : "A"
      const forged = [made.booking.reference, row.id, row.cancelTokenHash!, made.token.slice(0, -1), made.token.slice(0, -1) + last, "", "' or 1=1 --"]
      for (const token of forged) {
        expect(await getBookingByToken(token, { db: tx, now })).toBeNull()
        await cancelByToken(token, { db: tx, now })
      }
      expect((await read(row.id)).status).toBe("booked")
      // And the real link shows no phone number or note, in case it's passed on.
      expect(JSON.stringify(await getBookingByToken(made.token, { db: tx, now }))).not.toContain(row.clientPhone!.slice(4))
    }))

  it("a script that books again and again is stopped, even with a new phone number each time", () =>
    rolledBack(async (tx) => {
      const { hashKey } = await import("@/lib/rate-limit")
      const { rateLimit } = await import("./schema")
      const address = randomUUID()
      // 30 already this hour.
      await tx.insert(rateLimit).values({ key: hashKey("booking", address), count: 30, expiresAt: new Date(Date.now() + 3_600_000) })
      expect(await book(tx, {}, address)).toEqual({ ok: false, reason: "refused" })
      // A new hour, but 60 today.
      const other = randomUUID()
      await tx.insert(rateLimit).values({ key: hashKey("booking-day", other), count: 60, expiresAt: new Date(Date.now() + 3_600_000) })
      expect(await book(tx, {}, other)).toEqual({ ok: false, reason: "refused" })
      expect(await book(tx, { trap: "555" })).toMatchObject({ ok: false })
    }))

  it("keeps code in the name and note as plain text, and out of the calendar file's structure", () =>
    rolledBack(async (tx) => {
      const name = `<script>alert(1)</script>`
      const note = `"><img src=x onerror=alert(1)>'; drop table booking; --`
      const made = await book(tx, { name, note })
      if (!made.ok) throw new Error(JSON.stringify(made))
      const [row] = await tx.select().from(booking).where(eq(booking.reference, made.booking.reference))
      expect([row.clientName, row.note]).toEqual([name, note])
      const evil = { ...made.booking, serviceName: "Cut\r\nEND:VEVENT\r\nBEGIN:VEVENT" }
      const file = bookingCalendar(evil, { shopName: "S", address: "A", url: "https://example.test", now })
      expect(file.match(/^BEGIN:VEVENT/gm)).toHaveLength(1)
    }))
})

describe.concurrent("clients' details", () => {
  it("go after 12 months, and nothing newer does", () =>
    rolledBack(async (tx) => {
      const { put, read } = await setup(tx)
      const old = await put("2094-06-15T08:59:00Z", { status: "done", cancelTokenHash: randomUUID() })
      const recent = await put("2094-06-15T09:01:00Z", { status: "done" })
      await tx.insert(auditLog).values({ action: "test-old", at: new Date("2094-06-01T00:00:00Z") })
      await cleanUp({ db: tx, now })
      expect(await read(old.id)).toMatchObject({ clientName: REMOVED_NAME, clientPhone: null, note: null, cancelTokenHash: null, status: "done" })
      expect(await read(recent.id)).toMatchObject({ clientName: "Test Client", clientPhone: recent.clientPhone })
      expect(await tx.select().from(auditLog).where(eq(auditLog.action, "test-old"))).toHaveLength(0)
      // The admin can still open the booking, and a second run finds nothing left to do.
      expect(await getAdminBooking(old.id, { db: tx, now })).toMatchObject({ clientName: REMOVED_NAME, phone: null })
      expect((await cleanUp({ db: tx, now })).bookings).toBe(0)
    }))

  it("go when the client asks, from all their bookings and nobody else's", () =>
    rolledBack(async (tx) => {
      const { user, put, read } = await setup(tx)
      const admin = await user("admin")
      const clientPhone = phone()
      const a = await put("2095-01-10T09:00:00Z", { clientPhone, status: "done" })
      const b = await put("2095-02-10T09:00:00Z", { clientPhone, status: "cancelled" })
      const other = await put("2095-02-10T09:00:00Z")
      const ahead = await put("2095-06-20T09:00:00Z", { clientPhone })
      expect(await removeClient(admin.id, a.id, { db: tx, now })).toEqual({ ok: false, reason: "upcoming" })
      await tx.update(booking).set({ status: "cancelled" }).where(eq(booking.id, ahead.id))
      expect(await removeClient(admin.id, a.id, { db: tx, now })).toEqual({ ok: true, count: 3 })
      for (const x of [a, b, ahead]) expect(await read(x.id)).toMatchObject({ clientName: REMOVED_NAME, clientPhone: null, note: null })
      expect((await read(other.id)).clientName).toBe("Test Client")
      expect(await removeClient(admin.id, a.id, { db: tx, now })).toEqual({ ok: false, reason: "gone" })
      expect(await setBookingStatus(admin.id, b.id, "booked", { db: tx, now })).toMatchObject({ ok: false })
      const logged = await tx.select().from(auditLog).where(eq(auditLog.userId, admin.id))
      expect(JSON.stringify(logged)).not.toContain(clientPhone)
    }))

  it("can't be cleaned by a stranger", async () => {
    const call = (authorization?: string) => cron(new Request("http://x.test", { headers: authorization ? { authorization } : {} }))
    vi.stubEnv("CRON_SECRET", "")
    for (const a of [undefined, "Bearer ", "Bearer undefined"]) expect((await call(a)).status).toBe(401)
    vi.stubEnv("CRON_SECRET", "a-long-test-secret")
    for (const a of [undefined, "Bearer nope", "a-long-test-secret"]) expect((await call(a)).status).toBe(401)
    vi.unstubAllEnvs()
  })
})
