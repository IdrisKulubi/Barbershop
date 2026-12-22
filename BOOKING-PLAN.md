# Booking system: build plan (phases 14 to 20)

Clients book on the site, bookings are saved in Neon, providers see them at `/provider`, the owner runs the shop at `/admin`.
Same rhythm as `PLAN.md`: one phase at a time, reviewed in the browser before the next one.

Read first: `AGENTS.md` → `DESIGN.md` → this file. Status: ☐ not started · ◐ in progress · ☑ done

| Phase | What you can try at the end | Status |
| --- | --- | --- |
| 14 | Database connected, tables created, the 8 providers and services loaded | ☐ |
| 15 | Log in, change a password, log out; locked out after too many wrong tries | ☐ |
| 16 | Owner adds a provider, resets a password, switches someone off | ☐ |
| 17 | A client books on the site and the booking is saved | ☐ |
| 18 | Providers see General and Personal bookings on their phones | ☐ |
| 19 | Owner sees every booking and the shop's numbers | ☐ |
| 20 | Security review, privacy, backups, go live | ☐ |

## 1. Who does what

| | Client | Provider | Admin (owner) |
| --- | --- | --- | --- |
| Account | None needed | Created by the admin | Created once by the seed script |
| Book | Yes | No | Yes, for walk-ins and phone calls |
| See bookings | Only their own, through a private link | Their own + General | All |
| Change bookings | Cancel their own | Take a General one, mark done / no-show | Everything, including reassign |
| People and passwords | No | Own password only | Add, edit, switch off, reset |

## 2. The booking rules

**Client enters:** service → person ("Anyone" or a name) → day → time → name and phone. Optional note (200 characters).
Service and person are additions to the original list: without them we can't tell how long it takes or whose it is.

**General and Personal**
- "Anyone" makes a **General** booking. Every active provider sees it.
- Choosing a name makes a **Personal** booking. Only that provider and the admin see it.
- A provider taps **Take** on a General booking and it moves to their Personal list. If two tap at once, only the first gets it;
  the other sees "Already taken by …".
- In General, the client's phone number stays hidden until the booking is taken.

**No double bookings**
- The database itself refuses two overlapping active bookings for one provider (exclusion constraint), not only the code.
- General bookings count against the shop: at any time, Personal + General can't exceed the number of active providers.
  This check runs inside a transaction with a lock per day, so simultaneous bookings can't slip through.
- v1 assumes every provider can do every service, until the shop tells us who does what.

**Status:** `booked` → `done`, `no_show` or `cancelled`. Bookings are never deleted from a dashboard.

**Times** are stored in UTC and shown in Africa/Nairobi. Slot rules reuse `lib/booking.ts` and `lib/hours.ts`, checked again on
the server. A service's name, price and length are copied onto the booking, so later edits don't change old records.

## 3. Setup, copied from your other projects

Structure from `freelance/waste-manager`, the most recent of your Neon + Drizzle freelance apps, and one with this same login flow.

```
db/drizzle.ts        Neon pool + Drizzle client (default export db)
db/schema.ts         all tables
db/seed.ts           first admin, 8 providers, services
drizzle/             generated migrations, committed
drizzle.config.ts    reads POSTGRES_URL from .env.local
auth.ts              Auth.js v5, phone or username + password
proxy.ts             only runs on /provider and /admin
lib/auth/            credentials, session, roles
lib/actions/         bookings, users, account
lib/data/            the only files that read the database
app/provider/  app/admin/  app/login/  app/booking/[token]/
```

Scripts: `db:generate`, `db:migrate`, `db:seed`, `db:studio`. Migrations only, no `db:push` on the live database.

**Changed from waste-manager**
- Its password reset leaves devices already logged in. Ours adds a `session_version`, so a reset, a password change or switching
  someone off signs them out everywhere.
- Adds limits per network address on login and booking. waste-manager only locks the account.
- Neon only, without the second `pg` driver.

**Tables**

| Table | Holds |
| --- | --- |
| `app_user` | name, username, phone, password hash, role (`admin` / `provider`), active, must change password, failed logins, locked until, session version |
| `provider` | the public profile: slug, display name, photo, order, bookable; linked to `app_user` |
| `service` | name, category, minutes, optional price, active |
| `booking` | reference, service + copied details, provider (empty = General), start, end, client name, phone, note, status, hashed cancel token, who changed it |
| `rate_limit` | counters for login and booking, keyed by a hash |
| `audit_log` | who did what and when: logins, resets, booking changes |

## 4. Security

**Passwords and login**
- Stored as bcrypt hashes. Nobody can read them, including the admin.
- **A different temporary password per person, shown to the admin once**, instead of one shared default. With a shared default,
  anyone who knows it could open any newly created or reset account before its owner does.
- The temporary password opens only the "choose your password" screen, and expires after 48 hours.
- Forgot password: the login page says to contact the admin, who taps Reset.
- 5 wrong tries lock the account for 15 minutes. The same message for a wrong name or wrong password.
- No public sign-up. Sessions last 8 hours, in `HttpOnly`, `Secure`, `SameSite=Lax` cookies.

**Access**
- Every page and every action checks the user again in the database. `proxy.ts` only redirects; it is never the protection.
- Provider queries always filter by the logged-in provider on the server. An id sent by the browser is never trusted.
- An admin can't switch off or demote the last admin.

**Public booking form**
- Every field validated on the server with zod. Drizzle's parameterised queries only, no SQL built from text.
- Limits per network address and phone number, a hidden trap field for bots, at most 3 upcoming bookings per phone.
- The site never says whether a phone number has bookings. Cancel links use a long random token, stored only as a hash.

**Site-wide:** security headers and a content security policy, `noindex` on dashboards, secrets only in `.env.local` and Vercel,
no client details in logs or URLs.

No system can be promised unbreakable. Phase 20 tests these protections by trying to get around them.

## 5. Design

`DESIGN.md` stays the source of truth: same tokens, type, radii and brass rules. From the Apple skill:
- **Phone first for providers.** Opens on Today, next client at the top, one main action per card, bottom tab bar in thumb reach.
- **Instant response.** Buttons react on press; Take and Done update at once and roll back with a message if they fail.
- **Undo over "Are you sure?"** for Done and No-show. Confirm only cancelling and password resets.
- **Clear places.** Tabs named for their contents: General, Personal, Account. Sheets close the way they opened.
- **Calm.** No GSAP, parallax or hero effects in dashboards. Short, interruptible transitions; cross-fades with reduced motion.
- Loading, empty, error and offline states are designed for every screen.

---

## Phase 14: Database foundation ☐

- Install `drizzle-orm`, `@neondatabase/serverless`, `drizzle-kit`, `zod`, `tsx`, `server-only`. Config, client and scripts as in §3.
- All tables, indexes and the no-overlap constraint, as a committed migration. Seed safe to run twice.
- `.env.example` with names only, and a `.gitignore` exception so it can be committed.

**Done when:** migration and seed run on a Neon development branch; an overlapping booking inserted directly is refused; the site
still builds without a database.
**Needs from you:** a Neon project, with its pooled connection string pasted into `.env.local` (not in chat).

## Phase 15: Accounts and login ☐

- `next-auth` v5 + `bcryptjs`. `/login`, forced password change, Account screen, log out. `/provider` and `/admin` send you to log in.
- Lockout, address limits, `session_version`, audit log.

**Done when:** tests cover lockout, expired temporary passwords and sign-out-everywhere; a provider opening `/admin` gets a 403;
the home page is still static.

## Phase 16: Admin, people ☐

- `/admin/people`: list, add, edit, switch off, reset password (temporary password shown once, with Copy).
- The site's team section and booking list read bookable providers from the database, cached and refreshed on change.
  New people show initials until they have a photo; photo upload is later work.

**Done when:** a new person can log in and appears on the site; one switched off is signed out and disappears from booking.

## Phase 17: Client booking ☐

- Booking drawer: add the person step, show only free times, save to the database.
- Confirmation: reference, day, time, person, Add to calendar, private cancel link. WhatsApp becomes an optional "Message the shop".
- If a slot goes while someone is typing, keep their details and offer the nearest free times.

**Done when:** two simultaneous requests for one slot give exactly one booking; limits work; works at 375px and by keyboard;
first-load JS stays under 290KB.

## Phase 18: Provider dashboard ☐

- `/provider`: General and Personal tabs with counts, grouped by day. Tap to call. Take, Done, No-show, with undo.
- Refreshes when reopened and every 30 seconds while on screen.

**Done when:** two providers taking the same booking gives one winner; one provider can't open or change another's booking, even by
editing the request.

## Phase 19: Admin dashboard ☐

- `/admin`: today at a glance, then bookings by day, by service, by provider, busiest hours, General vs Personal, no-show rate.
  Range: today, 7 days, 30 days.
- `/admin/bookings`: search, filter, add, reassign, reschedule, cancel. `/admin/services`: prices, minutes, on/off.
- Revenue stays hidden until every service has a real price, and is labelled an estimate from completed bookings.

**Done when:** every number matches a direct database query on test data; charts are readable in dark, light and at 375px.

## Phase 20: Security review and go live ☐

- Try to break it: other people's bookings, forged ids, role changes, repeated logins, scripted bookings, script in the note field.
- Dependency audit, headers check, a restore tested from Neon.
- Privacy notice by the form, and how long client details are kept (suggested: 12 months, then names and phones are removed).
  Check the shop's duties under Kenya's Data Protection Act, including whether it must register.
- Separate Neon branches for development and live. Seed password removed after first login.

**Done when:** each attack above has a test that fails safely, and the owner has used the system on a real phone.

---

## 6. Needed from the shop

- **Real opening hours, before Phase 17 goes live.** Today's hours are samples, and the system would accept bookings on them.
- Real length of each service, and who does which. Prices, for revenue.
- Each provider's phone number, for login. Who the admin is.

## 7. Later, not in this build

Alerts to providers' phones for new bookings (until then they see them when they open the dashboard), SMS reminders and phone
verification, days off per provider, M-Pesa deposits, photo upload.
