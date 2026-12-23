"use server"

import { headers } from "next/headers"

import * as bookings from "@/lib/bookings"
import { logError } from "@/lib/log"
import { clientAddress } from "@/lib/rate-limit"

// Public: anyone can call these. All checks are in lib/bookings.ts.

export async function createBooking(input: bookings.BookingInput): Promise<bookings.BookingResult | { ok: false; reason: "failed" }> {
  try {
    return await bookings.createBooking(input, { address: clientAddress(await headers()) })
  } catch (error) {
    logError("Booking failed", error)
    return { ok: false, reason: "failed" }
  }
}

export async function cancelBooking(token: string): Promise<boolean> {
  try {
    return await bookings.cancelByToken(token)
  } catch (error) {
    logError("Cancelling failed", error)
    return false
  }
}
