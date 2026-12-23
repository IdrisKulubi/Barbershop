// Every table for bookings and dashboards (BOOKING-PLAN.md §3). Change it here, then `pnpm db:generate` and `pnpm db:migrate`.

import { sql } from "drizzle-orm"
import {
  bigserial,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"

const tstz = (name: string) => timestamp(name, { withTimezone: true })

const E164 = sql.raw(`'^\\+[1-9][0-9]{7,14}$'`)

// ---------- Enums ----------

export const appRoleEnum = pgEnum("app_role", ["admin", "provider"])
/** Same ids as ServiceCategory in lib/content.ts. */
export const serviceCategoryEnum = pgEnum("service_category", ["cuts", "beard", "spa"])
export const bookingStatusEnum = pgEnum("booking_status", ["booked", "done", "no_show", "cancelled"])

// ---------- People ----------

/** Someone who can log in. Clients never have an account. */
export const appUser = pgTable(
  "app_user",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    username: text("username").notNull(),
    fullName: text("full_name").notNull(),
    /** E.164, e.g. +254712345678. Can be used to log in. */
    phone: text("phone"),
    passwordHash: text("password_hash").notNull(),
    role: appRoleEnum("role").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    /** Set while the password is a temporary one from the admin; it stops working after this. */
    temporaryPasswordExpiresAt: tstz("temporary_password_expires_at"),
    failedLoginCount: integer("failed_login_count").notNull().default(0),
    lockedUntil: tstz("locked_until"),
    /** Goes up on password change, reset or switch-off. Sessions carrying an older number are signed out. */
    sessionVersion: integer("session_version").notNull().default(1),
    lastLoginAt: tstz("last_login_at"),
    createdAt: tstz("created_at").notNull().defaultNow(),
    updatedAt: tstz("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("app_user_username_uq").on(sql`lower(${t.username})`),
    uniqueIndex("app_user_phone_uq").on(t.phone),
    check("app_user_phone_ck", sql`${t.phone} ~ ${E164}`),
  ]
)

/** The public profile clients choose from. Linked to a login once the admin creates one. */
export const provider = pgTable(
  "provider",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => appUser.id, { onDelete: "set null" }),
    slug: text("slug").notNull(),
    displayName: text("display_name").notNull(),
    /** Path in /public. Empty: the site shows initials. */
    photo: text("photo"),
    sortOrder: integer("sort_order").notNull().default(0),
    /** Shown on the site and open for bookings. */
    isBookable: boolean("is_bookable").notNull().default(true),
    createdAt: tstz("created_at").notNull().defaultNow(),
    updatedAt: tstz("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("provider_slug_uq").on(t.slug), uniqueIndex("provider_user_uq").on(t.userId)]
)

// ---------- Services ----------

export const service = pgTable(
  "service",
  {
    /** Same id as in lib/content.ts, which holds the photo and description. */
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    category: serviceCategoryEnum("category").notNull(),
    durationMin: integer("duration_min").notNull(),
    /** Empty until the shop confirms it. Never guess. */
    priceKsh: integer("price_ksh"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: tstz("created_at").notNull().defaultNow(),
    updatedAt: tstz("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check("service_duration_ck", sql`${t.durationMin} between 5 and 480`),
    check("service_price_ck", sql`${t.priceKsh} > 0`),
  ]
)

// ---------- Bookings ----------

/** In place of the client's name once their details are removed (lib/retention.ts). */
export const REMOVED_NAME = "Removed"

export const booking = pgTable(
  "booking",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Short code the client can read out. Not a secret: it never opens a booking by itself. */
    reference: text("reference").notNull(),
    /** Empty = General: any provider can take it. */
    providerId: uuid("provider_id").references(() => provider.id, { onDelete: "restrict" }),
    /** When a provider took it from General. Empty with a provider = the client asked for them by name. */
    takenAt: tstz("taken_at"),
    serviceId: text("service_id")
      .notNull()
      .references(() => service.id, { onDelete: "restrict" }),
    // Copied when booking, so later edits to a service don't rewrite history.
    serviceName: text("service_name").notNull(),
    durationMin: integer("duration_min").notNull(),
    priceKsh: integer("price_ksh"),
    startsAt: tstz("starts_at").notNull(),
    /** An estimate: start + the service's usual length. Never blocks another booking. */
    endsAt: tstz("ends_at").notNull(),
    clientName: text("client_name").notNull(),
    /** Empty only once the client's details are removed. */
    clientPhone: text("client_phone"),
    note: text("note"),
    status: bookingStatusEnum("status").notNull().default("booked"),
    /** SHA-256 of the token in the client's private link. The token itself is never stored. */
    cancelTokenHash: text("cancel_token_hash"),
    /** Empty = booked by the client on the site; otherwise the admin who added it. */
    createdById: uuid("created_by_id").references(() => appUser.id, { onDelete: "set null" }),
    updatedById: uuid("updated_by_id").references(() => appUser.id, { onDelete: "set null" }),
    createdAt: tstz("created_at").notNull().defaultNow(),
    updatedAt: tstz("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("booking_reference_uq").on(t.reference),
    uniqueIndex("booking_cancel_token_uq").on(t.cancelTokenHash),
    index("booking_starts_idx").on(t.startsAt),
    // Times are rough arrival times, so bookings may overlap: the next client waits a little. The one hard rule is
    // that nobody gets two clients at the very same time. General bookings (no provider) aren't covered.
    uniqueIndex("booking_provider_time_uq").on(t.providerId, t.startsAt).where(sql`${t.status} = 'booked'`),
    index("booking_provider_starts_idx").on(t.providerId, t.startsAt),
    index("booking_phone_idx").on(t.clientPhone, t.startsAt),
    check("booking_taken_ck", sql`${t.takenAt} is null or ${t.providerId} is not null`),
    check("booking_time_ck", sql`${t.endsAt} > ${t.startsAt}`),
    check("booking_name_ck", sql`char_length(${t.clientName}) between 1 and 80`),
    check("booking_note_ck", sql`char_length(${t.note}) <= 200`),
    check("booking_removed_ck", sql`${t.clientPhone} is not null or ${t.clientName} = 'Removed'`),
    check("booking_phone_ck", sql`${t.clientPhone} ~ ${E164}`),
  ]
)

// ---------- Safety ----------

/** Counters for login and booking attempts. Keys are hashes, so no phone or address is readable here. */
export const rateLimit = pgTable(
  "rate_limit",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull().default(1),
    expiresAt: tstz("expires_at").notNull(),
  },
  (t) => [index("rate_limit_expires_idx").on(t.expiresAt)]
)

/** Who did what, and when. Never put passwords, tokens or client details in `details`. */
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    at: tstz("at").notNull().defaultNow(),
    /** Empty for clients, failed logins with an unknown name, and scripts. */
    userId: uuid("user_id").references(() => appUser.id, { onDelete: "set null" }),
    /** e.g. "login", "login_failed", "password_reset", "booking_cancelled". */
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    details: jsonb("details").$type<Record<string, unknown>>(),
  },
  (t) => [index("audit_log_at_idx").on(t.at), index("audit_log_target_idx").on(t.targetType, t.targetId)]
)

export type AppUser = typeof appUser.$inferSelect
export type Provider = typeof provider.$inferSelect
export type ServiceRow = typeof service.$inferSelect
export type Booking = typeof booking.$inferSelect
export type BookingStatus = Booking["status"]
