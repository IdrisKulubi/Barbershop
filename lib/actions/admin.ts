"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import * as bookings from "@/lib/admin-bookings"
import type { BookingErrors, BookingFilters, FoundBookings } from "@/lib/admin-bookings"
import { requireRole } from "@/lib/auth/session"
import { logError } from "@/lib/log"
import * as retention from "@/lib/retention"
import { updateService, type ServiceErrors } from "@/lib/services-admin"

// Anyone can call these directly, so each one checks for an admin first and trusts nothing the browser sends.

const FAILED = "That didn't save. Check your connection and try again."
const text = (form: FormData, name: string) => {
  const value = form.get(name)
  return typeof value === "string" ? value.slice(0, 300) : ""
}
const id = z.uuid()
const refreshAdmin = () => revalidatePath("/admin", "layout")

/** Not a page address with ?q=…, so clients' names and numbers never end up in browser history or server logs. */
export async function findBookings(filters: BookingFilters): Promise<FoundBookings | null> {
  await requireRole("admin")
  const parsed = bookings.bookingFilters.safeParse(filters)
  if (!parsed.success) return null
  try {
    return await bookings.findBookings(parsed.data)
  } catch (error) {
    logError("Booking search failed", error)
    return null
  }
}

export type BookingState = { errors?: BookingErrors; saved?: number }

/** Runs the change and turns a crash into a message, without the client's details in the log. */
async function save(work: () => Promise<bookings.SaveResult>): Promise<bookings.SaveResult> {
  try {
    const result = await work()
    if (result.ok) refreshAdmin()
    return result
  } catch (error) {
    logError("Admin booking change failed", error)
    return { ok: false, errors: { form: FAILED } }
  }
}

export async function addBooking(_prev: BookingState, form: FormData): Promise<BookingState> {
  const admin = await requireRole("admin")
  const fields = ["service", "person", "date", "time", "name", "phone", "note"] as const
  const result = await save(() => bookings.addBooking(admin.id, Object.fromEntries(fields.map((f) => [f, text(form, f)]))))
  if (!result.ok) return { errors: result.errors }
  redirect(`/admin/bookings/${result.id}`)
}

export async function changeBooking(prev: BookingState, form: FormData): Promise<BookingState> {
  const admin = await requireRole("admin")
  const bookingId = id.parse(form.get("bookingId"))
  const input = { person: text(form, "person"), date: text(form, "date"), time: text(form, "time") }
  const result = await save(() => bookings.changeBooking(admin.id, bookingId, input))
  return result.ok ? { saved: (prev.saved ?? 0) + 1 } : { errors: result.errors }
}

const statusInput = z.tuple([id, z.enum(["booked", "done", "no_show", "cancelled"])])

/** The error to show, or null when it worked. */
export async function setBookingStatus(bookingId: string, status: z.infer<typeof statusInput>[1]): Promise<string | null> {
  const admin = await requireRole("admin")
  const input = statusInput.parse([bookingId, status])
  const result = await save(() => bookings.setBookingStatus(admin.id, ...input))
  return result.ok ? null : (result.errors.form ?? FAILED)
}

export async function moveUpcomingToGeneral(providerId: string): Promise<string | null> {
  const admin = await requireRole("admin")
  const target = id.parse(providerId)
  try {
    await bookings.moveUpcomingToGeneral(admin.id, target)
    refreshAdmin()
    return null
  } catch (error) {
    logError("Moving bookings failed", error)
    return FAILED
  }
}

export async function removeClient(bookingId: string): Promise<string | null> {
  const admin = await requireRole("admin")
  const target = id.parse(bookingId)
  try {
    const result = await retention.removeClient(admin.id, target)
    refreshAdmin()
    if (!result.ok && result.reason === "upcoming") return "They still have a booking ahead. Cancel it first."
    return null
  } catch (error) {
    logError("Removing a client's details failed", error)
    return FAILED
  }
}

export type ServiceState = { errors?: ServiceErrors; saved?: number }

export async function saveService(prev: ServiceState, form: FormData): Promise<ServiceState> {
  const admin = await requireRole("admin")
  try {
    const result = await updateService(admin.id, text(form, "serviceId"), {
      price: text(form, "price"),
      minutes: text(form, "minutes"),
      isActive: form.get("isActive") === "on",
    })
    if (!result.ok) return { errors: result.errors }
  } catch (error) {
    logError("Saving a service failed", error)
    return { errors: { form: FAILED } }
  }
  // The home page is static: build it again with the new price.
  revalidatePath("/")
  refreshAdmin()
  return { saved: (prev.saved ?? 0) + 1 }
}
