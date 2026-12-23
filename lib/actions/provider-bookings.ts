"use server"

import { z } from "zod"

import { requireRole } from "@/lib/auth/session"
import { logError } from "@/lib/log"
import * as bookings from "@/lib/provider-bookings"
import type { Me, ProviderBookings, ProviderResult } from "@/lib/provider-bookings"

// Anyone can call these directly, so each one checks the login first. Whose bookings they are comes from that login.

async function requireMe(): Promise<Me> {
  const user = await requireRole("provider")
  if (!user.providerId) throw new Error("This login has no provider profile.")
  return { userId: user.id, providerId: user.providerId }
}

const changeInput = z.tuple([z.uuid(), z.enum(["take", "give_back", "done", "no_show", "reopen"])])

export type ChangeOutcome = { result: ProviderResult | { ok: false; reason: "failed" }; bookings: ProviderBookings | null }

/** Makes the change and sends the latest lists back in the same trip. */
export async function changeBooking(bookingId: string, action: bookings.ProviderAction): Promise<ChangeOutcome> {
  const me = await requireMe()
  const input = changeInput.safeParse([bookingId, action])
  if (!input.success) return { result: { ok: false, reason: "changed" }, bookings: null }
  let result: ChangeOutcome["result"]
  try {
    result = await bookings.changeProviderBooking(me, ...input.data)
  } catch (error) {
    logError("Provider booking change failed", error)
    return { result: { ok: false, reason: "failed" }, bookings: null }
  }
  // The change is saved by now, so a failure here must not look like it wasn't. The next refresh catches up.
  const latest = await bookings.listProviderBookings(me).catch((error) => {
    logError("Provider bookings failed", error)
    return null
  })
  return { result, bookings: latest }
}
