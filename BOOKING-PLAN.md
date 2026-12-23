# Booking system: build plan (phases 14 to 20)

Clients book on the site, bookings are saved in Neon, providers see them at `/provider`, the owner runs the shop at `/admin`.
Same rhythm as `PLAN.md`: one phase at a time, reviewed in the browser before the next one.

Read first: `AGENTS.md` → `DESIGN.md` → this file. Status: ☐ not started · ◐ in progress · ☑ done

| Phase | What you can try at the end | Status |
| --- | --- | --- |
| 14 | Database connected, tables created, the 8 providers and services loaded | ☑ |
| 15 | Log in, change a password, log out; locked out after too many wrong tries | ☑ |
| 16 | Owner adds a provider, resets a password, switches someone off | ☑ |
| 17 | A client books on the site and the booking is saved | ☐ |
| 18 | Providers see General and Personal bookings on their phones | ☐ |
| 19 | Owner sees every booking and the shop's numbers | ☐ |
| 20 | Security review, privacy, backups, go live | ☐ |

## 1. Who does what

| | Client | Provider | Admin (owner) |
| --- | --- | --- | --- |
| Account | None needed | Created by the admin | Created with `pnpm db:owner` |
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

**Times are a guide, not a promise** (changed in Phase 17: haircuts run over and the power goes)
- A booking says roughly when to come. Clients are told there may be a short wait.
- A booking takes its start time only. A 45-minute cut at 10:00 doesn't block 10:30, even with the same person.
- The one hard rule: nobody gets two clients at the very same time. The database itself refuses it (unique index), not only the code.
- At one start time there are never more bookings, Personal and General together, than active providers. This is checked in a
  transaction with a lock per day, so simultaneous bookings can't slip through.
- Later screens follow this too: never mark a client late or a no-show automatically, and don't warn about overlaps.
- v1 assumes every provider can do every service, until the shop tells us who does what.

**Status:** `booked` → `done`, `no_show` or `cancelled`. Bookings are never deleted from a dashboard.

**Times** are stored in UTC and shown in Africa/Nairobi. Slot rules reuse `lib/booking.ts` and `lib/hours.ts`, checked again on
the server. A service's name, price and length are copied onto the booking, so later edits don't change old records.

## 3. Setup, copied from your other projects

Structure from `freelance/waste-manager`, the most recent of your Neon + Drizzle freelance apps, and one with this same login flow.

```
db/drizzle.ts        Neon pool + Drizzle client (default export db)
db/schema.ts         all tables
db/seed.ts           services and the 8 providers (first admin: `db/owner.ts`)
drizzle/             generated migrations, committed
drizzle.config.ts    reads POSTGRESQL_URL from .env.local
auth.ts              Auth.js v5, phone or username + password
proxy.ts             only runs on the staff pages
lib/auth/            credentials, session, roles
lib/actions/         bookings, users, account
lib/data/            the only files that read the database
app/provider/  app/admin/  app/login/  app/booking/[token]/
```

Scripts: `db:generate`, `db:migrate`, `db:seed`, `db:studio`, `test:db` (rule tests on the real database, all rolled back). Migrations only, no `db:push` on the live database.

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

## Phase 14: Database foundation ☑

- Install `drizzle-orm`, `@neondatabase/serverless`, `drizzle-kit`, `zod`, `tsx`, `server-only`. Config, client and scripts as in §3.
- All tables, indexes and the no-overlap constraint, as a committed migration. Seed safe to run twice.
- `.env.example` with names only, and a `.gitignore` exception so it can be committed.

**Done when:** migration and seed run on a Neon development branch; an overlapping booking inserted directly is refused; the site
still builds without a database.
**Result:** Neon connected (PostgreSQL 18), 6 tables, the no-overlap rule tested on the real database. The first admin login moves to
Phase 15, where password hashing is added.

## Phase 15: Accounts and login ☑

- `next-auth` v5 + `bcryptjs`. `/login`, forced password change, Account screen, log out. `/provider` and `/admin` send you to log in.
- Lockout, address limits, `session_version`, audit log.

**Done when:** tests cover lockout, expired temporary passwords and sign-out-everywhere; a provider opening `/admin` gets a 403;
the home page is still static.

**Built**
- `pnpm db:owner` creates the owner's login in the terminal (hidden password), or gives an admin a new password if they forget it.
- No `/api/auth` route: login and logout are server actions only, so nothing public can refresh an old session.
- Each try is counted before the password is checked, so parallel guesses share the same 5 tries.
- Smooth scrolling moved from the root layout to the home page; staff screens load without GSAP.
- `AUTH_SECRET` is needed in every environment. Use a different one on Vercel.
- `/provider` and `/admin` are empty screens until Phases 18 and 19.

## Phase 16: Admin, people ☑

- `/admin/people`: list, add, edit, switch off, reset password (temporary password shown once, with Copy).
- The site's team section and booking list read bookable providers from the database, cached and refreshed on change.
  New people show initials until they have a photo; photo upload is later work.

**Done when:** a new person can log in and appears on the site; one switched off is signed out and disappears from booking.

**Built**
- The rules are in `lib/auth/people.ts`, the site's list in `lib/data/team.ts` (`isOpenForBooking` decides who can be booked; Phase 17
  must use it too). The home page stays static and is rebuilt when the admin changes someone.
- The admin only manages providers here. Admin accounts can't be reset, edited or switched off from the site, so the owner can't be
  locked out; `pnpm db:owner` looks after them.
- Tick-box "Show on the site" hides someone who still needs to log in, e.g. on leave.
- To do in Phase 19: when switching someone off, show their upcoming bookings so the admin can move them.

## Phase 17: Client booking ☑

- Booking drawer: add the person step, show only free times, save to the database.
- Confirmation: reference, day, time, person, Add to calendar, private cancel link. WhatsApp becomes an optional "Message the shop".
- If a slot goes while someone is typing, keep their details and offer the nearest free times.

**Done when:** two simultaneous requests for one slot give exactly one booking; limits work; works at 375px and by keyboard;
first-load JS stays under 290KB.

**Built**
- The rules are in `lib/bookings.ts` (saving, limits, private link) and `lib/availability.ts` (free times). `/api/times` returns
  free times only, never who booked.
- Limits: 3 upcoming bookings per phone, 10 tries an hour per phone, 30 an hour per network address (many phones share one on
  mobile data). Every refusal reads the same, so the form can't be used to check whether a number has bookings.
- Sending the same details twice on a bad connection gives the same booking, not a second one.
- `/booking/<private link>`: see the booking, add to calendar, cancel until the start time. Only a hash of the link is stored.
- `lib/log.ts` keeps names and phone numbers out of the server logs.

## Phase 18: Provider dashboard ☑

- `/provider`: General and Personal tabs with counts, grouped by day. Tap to call. Take, Done, No-show, with undo.
- Refreshes when reopened and every 30 seconds while on screen.

**Done when:** two providers taking the same booking gives one winner; one provider can't open or change another's booking, even by
editing the request.

**Built**
- The rules are in `lib/provider-bookings.ts`. Whose bookings they are comes from the login, never from the browser. Someone else's
  booking answers exactly like one that doesn't exist.
- `booking.taken_at` remembers that a booking came from General. Use it in Phase 19 for General vs Personal.
- **Give back** returns a booking they took to General. One the client made by name can only be moved by the admin (Phase 19).
- The 30 second refresh reads `/api/provider/bookings` with a time limit, so a bad connection never blocks a tap.
- Done works all day (clients come early). No-show only shows once the time has come. Nothing is marked automatically.
- Bookings nobody marked stay under "Not marked yet" for 14 days.
- Someone switched off keeps their Personal bookings, and nobody else sees them. Phase 19 must let the admin move them.

## Phase 19: Admin dashboard ☑

- `/admin`: today at a glance, then bookings by day, by service, by provider, busiest hours, General vs Personal, no-show rate.
  Range: today, 7 days, 30 days.
- `/admin/bookings`: search, filter, add, reassign, reschedule, cancel. `/admin/services`: prices, minutes, on/off.
- Revenue stays hidden until every service has a real price, and is labelled an estimate from completed bookings.

**Done when:** every number matches a direct database query on test data; charts are readable in dark, light and at 375px.

**Built**
- The rules are in `lib/admin-bookings.ts`, `lib/services-admin.ts` and `lib/stats.ts`. Every action checks for an admin first.
- The admin can book any day and time, also outside opening hours. The one hard limit: nobody gets two clients at the very same time.
- Cancelled bookings are left out of every chart, so each chart adds up to the total. No-show rate counts marked bookings only.
- "Chose a person" means the client asked for them by name. Bookings from General count as "Anyone available", also once taken.
- Prices, minutes and on/off now come from the database, and the home page updates as soon as the admin saves. Photos and
  descriptions stay in `lib/content.ts`. A booking keeps the price it was made with.
- The booking search never puts a client's name or number in the page address, so it stays out of browser history and server logs.
- A person's page shows their upcoming bookings and can move them all to General. The dashboard warns about bookings held by
  someone switched off, and about earlier ones nobody marked.
- Clients aren't told automatically when the admin moves or cancels a booking. The screens remind the admin to call.

## Phase 20: Security review and go live ◐ (built; the live steps are left)

- Try to break it: other people's bookings, forged ids, role changes, repeated logins, scripted bookings, script in the note field.
- Dependency audit, headers check, a restore tested from Neon.
- Privacy notice by the form, and how long client details are kept (suggested: 12 months, then names and phones are removed).
  Check the shop's duties under Kenya's Data Protection Act, including whether it must register.
- Run the site in the region nearest the database (Neon is in us-east-2), or every booking step waits on the distance.
- Separate Neon branches for development and live. Seed password removed after first login.

**Done when:** each attack above has a test that fails safely, and the owner has used the system on a real phone.

**Built**
- Every attack above has a test: `db/security.db.test.ts`, `lib/security.test.ts` (also fails if a new staff page or action forgets
  to check who is asking), and the earlier ones for logins, other providers' bookings and two clients at once.
- **Security headers** (`lib/security-headers.ts`). Staff and booking pages get a fresh policy per visit from `proxy.ts`: an
  injected script doesn't run. Public pages are static files, so theirs still allows inline scripts; they show nothing visitors type.
- **Limits**: 300 looks at free times per 10 minutes and 60 bookings a day per address, on top of the earlier ones.
- **Clients' details** (`lib/retention.ts`): name, phone and note go 12 months after the visit, every night. The booking stays in the
  numbers. The admin can do it at once when a client asks. `/privacy` says all this, linked from the form and the footer.
- Dependencies: one known issue, in a tool used only for making migrations (an old `esbuild` inside `drizzle-kit`). It never runs
  on the site.
- There is no seed password: `pnpm db:owner` asks for it in the terminal.

**Left**, in `LAUNCH.md` §2: separate branches, the restore, deploying, the regulator, and the owner on a real phone.

---

## 6. Needed from the shop

- **Real opening hours, before booking goes live.** Today's hours are samples, and the system would accept bookings on them.
- Real length of each service, and who does which. Prices, for revenue.
- Each provider's phone number, for login. Who the admin is.

## 7. Later, not in this build

Alerts to providers' phones for new bookings (until then they see them when they open the dashboard), SMS reminders and phone
verification, days off per provider, M-Pesa deposits, photo upload.
