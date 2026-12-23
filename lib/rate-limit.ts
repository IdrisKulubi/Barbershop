import "server-only"

import { createHmac } from "node:crypto"
import { lt, sql } from "drizzle-orm"

import type { DbOrTx } from "@/db/drizzle"
import { rateLimit } from "@/db/schema"

/** Keyed hash: the table never holds a readable address or phone number. */
export function hashKey(scope: string, value: string): string {
  const secret = process.env.AUTH_SECRET
  if (!secret) throw new Error("AUTH_SECRET is not set.")
  return createHmac("sha256", secret).update(`${scope}:${value}`).digest("base64url")
}

/**
 * Counts one try and says whether it is allowed. One atomic statement, so parallel requests can't slip past.
 * `value` is what is being limited: a network address, a phone number or a user id.
 */
export async function takeAttempt(
  db: DbOrTx,
  { scope, value, max, windowMinutes }: { scope: string; value: string; max: number; windowMinutes: number }
): Promise<boolean> {
  const fresh = sql`now() + make_interval(mins => ${windowMinutes})`
  const [row] = await db
    .insert(rateLimit)
    .values({ key: hashKey(scope, value), count: 1, expiresAt: fresh })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${rateLimit.expiresAt} <= now() then 1 else ${rateLimit.count} + 1 end`,
        expiresAt: sql`case when ${rateLimit.expiresAt} <= now() then ${fresh} else ${rateLimit.expiresAt} end`,
      },
    })
    .returning({ count: rateLimit.count })
  // Now and then, clear out counters that no longer matter.
  if (Math.random() < 0.02) await db.delete(rateLimit).where(lt(rateLimit.expiresAt, sql`now()`))
  return row.count <= max
}

/**
 * The visitor's network address. Vercel sets these headers itself and drops any the visitor sends;
 * on another host, make sure its proxy does the same.
 */
export function clientAddress(headers: Headers): string {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown"
}
