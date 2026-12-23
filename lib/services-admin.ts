import "server-only"

import { and, count, eq, ne, sql } from "drizzle-orm"
import { z } from "zod"

import defaultDb, { type DbOrTx } from "@/db/drizzle"
import { service } from "@/db/schema"
import { audit } from "@/lib/audit"

export type ServiceErrors = Partial<Record<"price" | "minutes" | "form", string>>
export type ServiceResult = { ok: true } | { ok: false; errors: ServiceErrors }

/** "1,500" or "KSh 1500" → 1500. Whole shillings only. */
const wholeNumber = (s: string) => {
  const digits = s.replace(/ksh|[\s,]/gi, "")
  return /^\d{1,7}$/.test(digits) ? Number(digits) : NaN
}

const serviceInput = z.object({
  price: z.string().transform((s, ctx) => {
    if (!s.trim()) return null // not confirmed yet: the site says "Ask for price"
    const n = wholeNumber(s)
    if (!(n >= 1 && n <= 1_000_000)) ctx.addIssue({ code: "custom", message: "Enter a price in shillings, like 500, or leave it empty." })
    return n
  }),
  minutes: z.string().transform((s, ctx) => {
    const n = wholeNumber(s)
    if (!(n >= 5 && n <= 480)) ctx.addIssue({ code: "custom", message: "Enter the usual minutes, from 5 to 480." })
    return n
  }),
  isActive: z.boolean(),
})

/** New bookings use the new price and minutes. Ones already made keep what they had. */
export async function updateService(adminId: string, id: string, input: unknown, db: DbOrTx = defaultDb): Promise<ServiceResult> {
  const parsed = serviceInput.safeParse(input)
  if (!parsed.success) {
    const errors: ServiceErrors = {}
    for (const issue of parsed.error.issues) errors[(issue.path[0] as "price") ?? "form"] ??= issue.message
    return { ok: false, errors }
  }
  const { price, minutes, isActive } = parsed.data
  return db.transaction(async (tx) => {
    // One change at a time, so two can't each switch off the other's last service.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended('services', 0))`)
    if (!isActive) {
      const [{ others }] = await tx.select({ others: count() }).from(service).where(and(eq(service.isActive, true), ne(service.id, id)))
      if (others === 0) return { ok: false as const, errors: { form: "Keep at least one service on, or nobody can book." } }
    }
    const [row] = await tx
      .update(service)
      .set({ priceKsh: price, durationMin: minutes, isActive, updatedAt: sql`now()` })
      .where(eq(service.id, id))
      .returning({ id: service.id })
    if (!row) return { ok: false as const, errors: { form: "That service doesn't exist any more." } }
    await audit(tx, { userId: adminId, action: "service_edit", target: { type: "service", id }, details: { price, minutes, isActive } })
    return { ok: true as const }
  })
}
