// Login and password rules against the real database (`pnpm test:db`). Rolled back, except the parallel test, which
// needs separate connections and deletes its own row.
import { randomUUID } from "node:crypto"
import bcrypt from "bcryptjs"
import { eq, or, sql } from "drizzle-orm"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { attemptLogin } from "@/lib/auth/login"
import { changePassword } from "@/lib/auth/password"
import { hashKey, takeAttempt } from "@/lib/rate-limit"
import { appUser, auditLog, rateLimit } from "./schema"
import { db, pool, rolledBack, type Tx } from "./test-utils"

const PASSWORD = "mango tree 42"
let passwordHash: string
// A cheap hash: these tests are about the rules, not bcrypt's speed.
beforeAll(async () => void (passwordHash = await bcrypt.hash(PASSWORD, 4)))
afterAll(() => pool.end())

const newUser = (extra: Partial<typeof appUser.$inferInsert> = {}) => ({
  username: `t${randomUUID().slice(0, 12)}`,
  fullName: "Test",
  passwordHash,
  role: "provider" as const,
  mustChangePassword: false,
  ...extra,
})
async function addUser(tx: Tx, extra?: Partial<typeof appUser.$inferInsert>) {
  const [user] = await tx.insert(appUser).values(newUser(extra)).returning()
  const login = (password: string, identifier = user.username) =>
    attemptLogin({ identifier, password, address: user.id }, tx)
  const read = async () => (await tx.select().from(appUser).where(eq(appUser.id, user.id)))[0]
  return { user, login, read }
}
const refused = { ok: false, reason: "invalid" }

describe.concurrent("login", () => {
  it("accepts the right password by username or phone, and logs it", () =>
    rolledBack(async (tx) => {
      const { user, login } = await addUser(tx, { phone: "+254799999901" })
      expect(await login(PASSWORD, user.username.toUpperCase())).toMatchObject({ ok: true, user: { id: user.id } })
      expect(await login(PASSWORD, "0799 999 901")).toMatchObject({ ok: true })
      const log = await tx.select().from(auditLog).where(eq(auditLog.userId, user.id))
      expect(log.map((l) => l.action)).toEqual(["login", "login"])
    }))

  it("locks after 5 wrong tries, even for the right password, then opens again", () =>
    rolledBack(async (tx) => {
      const { user, login, read } = await addUser(tx)
      for (let i = 0; i < 5; i++) expect(await login("wrong")).toEqual(refused)
      expect((await read()).lockedUntil).not.toBeNull()
      expect(await login(PASSWORD)).toEqual(refused)

      await tx.update(appUser).set({ lockedUntil: sql`now() - interval '1 second'` }).where(eq(appUser.id, user.id))
      expect(await login("wrong")).toEqual(refused)
      expect(await read()).toMatchObject({ failedLoginCount: 1, lockedUntil: null })
      expect(await login(PASSWORD)).toMatchObject({ ok: true })
      expect(await read()).toMatchObject({ failedLoginCount: 0, lockedUntil: null })
    }))

  it("gives the same answer for unknown names and switched-off accounts", () =>
    rolledBack(async (tx) => {
      const { login } = await addUser(tx, { isActive: false })
      expect(await login(PASSWORD)).toEqual(refused)
      expect(await login(PASSWORD, "nobody-here")).toEqual(refused)
      expect(await login(PASSWORD, "' or 1=1 --")).toEqual(refused)
    }))

  it("refuses an expired temporary password, but only tells someone who has it", () =>
    rolledBack(async (tx) => {
      const { login } = await addUser(tx, { mustChangePassword: true, temporaryPasswordExpiresAt: new Date(Date.now() - 1000) })
      expect(await login("wrong")).toEqual(refused)
      expect(await login(PASSWORD)).toEqual({ ok: false, reason: "expired" })
    }))

  it("limits tries per address and starts again after the window", () =>
    rolledBack(async (tx) => {
      const take = () => takeAttempt(tx, { scope: "test", value: "a", max: 2, windowMinutes: 15 })
      expect([await take(), await take(), await take()]).toEqual([true, true, false])
      await tx.update(rateLimit).set({ expiresAt: sql`now() - interval '1 second'` }).where(eq(rateLimit.key, hashKey("test", "a")))
      expect(await take()).toBe(true)
    }))

  it("counts parallel guesses: 5 in total, not 5 each", async () => {
    const [user] = await db.insert(appUser).values(newUser()).returning()
    try {
      // 8 wrong guesses at once, then the right password: it must already be locked.
      const guess = (password: string) => attemptLogin({ identifier: user.username, password, address: user.id })
      await Promise.all(Array.from({ length: 8 }, () => guess("wrong")))
      expect(await guess(PASSWORD)).toEqual(refused)
      const checked = await db.select().from(auditLog).where(eq(auditLog.userId, user.id))
      expect(checked).toHaveLength(5)
    } finally {
      const source = hashKey("login", user.id)
      await db.delete(auditLog).where(or(eq(auditLog.userId, user.id), sql`${auditLog.details}->>'source' = ${source}`))
      await db.delete(rateLimit).where(eq(rateLimit.key, source))
      await db.delete(appUser).where(eq(appUser.id, user.id))
    }
  })
})

describe.concurrent("changing a password", () => {
  const next = "blue matatu 77"

  it("needs the current one, signs out every session, and works for the next login", () =>
    rolledBack(async (tx) => {
      const { user, login, read } = await addUser(tx)
      const change = (current: string, n = next, confirm = n) => changePassword(user.id, { current, next: n, confirm }, tx)
      expect(await change("")).toHaveProperty("current")
      expect(await change("wrong")).toHaveProperty("current")
      expect(await change(PASSWORD, next, "other 123")).toHaveProperty("confirm")
      expect(await change(PASSWORD, PASSWORD)).toHaveProperty("next")
      expect((await read()).sessionVersion).toBe(1)

      expect(await change(PASSWORD)).toBeNull()
      expect((await read()).sessionVersion).toBe(2)
      expect(await login(PASSWORD)).toEqual(refused)
      expect(await login(next)).toMatchObject({ ok: true })
    }))

  it("after a temporary password: no current one needed, but it must be a new one", () =>
    rolledBack(async (tx) => {
      const { user, read } = await addUser(tx, { mustChangePassword: true, temporaryPasswordExpiresAt: new Date(Date.now() + 60_000) })
      expect(await changePassword(user.id, { current: "", next: PASSWORD, confirm: PASSWORD }, tx)).toHaveProperty("next")
      expect(await changePassword(user.id, { current: "", next, confirm: next }, tx)).toBeNull()
      expect(await read()).toMatchObject({ mustChangePassword: false, temporaryPasswordExpiresAt: null })
    }))
})
