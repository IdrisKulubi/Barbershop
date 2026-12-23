"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import * as people from "@/lib/auth/people"
import type { NewLogin, PersonErrors, Result } from "@/lib/auth/people"
import { requireRole } from "@/lib/auth/session"

// Anyone can call these directly, so each one checks for an admin first and trusts nothing the browser sends.

export type PersonState = { errors?: PersonErrors; saved?: number; login?: NewLogin }

const text = (form: FormData, name: string) => {
  const value = form.get(name)
  return typeof value === "string" ? value.slice(0, 200) : ""
}
const personFields = (form: FormData) => ({
  name: text(form, "name"),
  username: text(form, "username"),
  phone: text(form, "phone"),
  isBookable: form.get("isBookable") === "on",
})
const id = z.uuid()

/** The home page is static: build it again so the team section and booking list match. */
const refreshSite = () => revalidatePath("/")
const refreshPeople = () => revalidatePath("/admin/people", "layout")

export async function addPerson(_prev: PersonState, form: FormData): Promise<PersonState> {
  const admin = await requireRole("admin")
  const result = await people.addPerson(admin.id, personFields(form))
  if (!result.ok) return { errors: result.errors }
  refreshSite()
  refreshPeople()
  return { login: result.login }
}

export async function giveLogin(_prev: PersonState, form: FormData): Promise<PersonState> {
  const admin = await requireRole("admin")
  const result = await people.giveLogin(admin.id, id.parse(form.get("providerId")), personFields(form))
  if (!result.ok) return { errors: result.errors }
  refreshPeople()
  return { login: result.login }
}

export async function editPerson(prev: PersonState, form: FormData): Promise<PersonState> {
  const admin = await requireRole("admin")
  const result = await people.editPerson(admin.id, id.parse(form.get("providerId")), personFields(form))
  if (!result.ok) return { errors: result.errors }
  refreshSite()
  refreshPeople()
  return { saved: (prev.saved ?? 0) + 1 }
}

export async function setPersonActive(providerId: string, active: boolean): Promise<Result> {
  const admin = await requireRole("admin")
  const result = await people.setPersonActive(admin.id, id.parse(providerId), z.boolean().parse(active))
  if (result.ok) {
    refreshSite()
    refreshPeople()
  }
  return result
}

export async function resetPassword(providerId: string): Promise<Result<{ login: NewLogin }>> {
  const admin = await requireRole("admin")
  const result = await people.resetPassword(admin.id, id.parse(providerId))
  if (result.ok) refreshPeople()
  return result
}
