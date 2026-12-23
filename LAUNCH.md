# Launch checklist

What's left before the site goes live, and who does it. Phase 13 of `PLAN.md`; QA results are there.
Tick items as they're done.

## 1. Client content (blocks launch)

All in `lib/content.ts`; `listPlaceholders()` lists what's left. Content only: no component changes needed.

**Done (2026-12-22, from the shop's files and Instagram @alphakingshavepalour)**
- [x] Name, logo, icons, area and landmark, phone / WhatsApp (0702 464 544), Instagram, TikTok
- [x] Team names and photos (Alpha, Amissa, Betty, Chance, Joy, Maggie, Titi, Vedaste)
- [x] Services: haircut, fade, kids' cut, shave, beard trim, massage, facial, facial massage
- [x] Real shop photos (stills from the Instagram reels, `public/shop`)

**Ask the shop**
- [ ] **Opening hours.** The ones on the site are SAMPLES, and they drive "Open now", booking slots and Google data.
- [ ] **Prices and durations**: the owner sets them in the admin's Services tab. Until then cards say "Ask for price".
- [ ] Is 0702 464 544 on WhatsApp? The "page not found" screen links to it. Bookings themselves go to the team's screens.
- [ ] Is the service list right and complete? Shaves, beard trims and fades are read from the logo and videos.
- [ ] Who does what (`specialty` per person), and that everyone is happy to have their photo online.
- [ ] Clients and staff in the Instagram stills are OK with being on the website.
- [ ] Google Maps link of the shop (now a search for the Equity Bank landmark) and the M-Pesa till.
- [ ] A large landscape photo for the hero, plus own photos for kids' cut, massage and facials (now stock, African clients).
- [ ] 3–6 real Google reviews, with permission. The section is hidden until there are some.
- [ ] Real numbers for the About section (years open, rating). Hidden until then.

## 2. Deploy (Idris)

In this order. Never paste a connection string, password or secret into a chat, an email or the code.

**Database (Neon console)**
- [ ] Make a second branch for development. Keep the other for live only, and put the development one in `.env.local`.
      From then on `pnpm test:db` and any trying out never touch real clients.
- [ ] Live branch: run `pnpm db:migrate`, then `pnpm db:seed`, with its `POSTGRESQL_URL` set for that one terminal only.
- [ ] Turn on two-step login for the Neon, Vercel and GitHub accounts. Whoever gets into those gets past everything else.
- [ ] **Practise a restore.** Make a branch from an hour ago, open it, check the bookings are there, delete it. Neon's free plan
      lets you go back 6 hours only, paid plans longer: decide whether losing more than that would hurt.

**Site (Vercel)**
- [ ] Create the project from the GitHub repo. Check in Vercel's terms that the plan allows a business's site.
- [ ] Environment variables for **Production**: `POSTGRESQL_URL` (live branch), `AUTH_SECRET` (new, not the one on your computer),
      `CRON_SECRET` (new), `NEXT_PUBLIC_SITE_URL` (the final domain). For **Preview**: the development branch and another secret.
- [ ] `vercel.json` runs the site in Cleveland (`cle1`), next to the database, and the clean-up every night at about 3:30 in Nairobi.
      The day after: Vercel's logs show `/api/cron/clean-up` answering 200.
- [ ] Connect the domain; check HTTPS and `www` → apex (or the reverse) redirect.

**Owner**
- [ ] Run `pnpm db:owner` against the live branch, with the owner typing the password. It asks in the terminal; nothing is stored.
- [ ] The owner logs in on their own phone, gives each person a login, sets prices, adds a booking, moves it, cancels it.
- [ ] Each person logs in once and picks their own password.

**After it's live**
- [ ] Lighthouse (mobile) against REQUIREMENTS §8.1: LCP < 2.5s, CLS < 0.05, INP < 200ms.
- [ ] Google Search Console: verify the domain, submit `/sitemap.xml`. Rich Results Test on the live URL (HairSalon JSON-LD).
- [ ] Google Business Profile: set the website link.
- [ ] Share the URL in WhatsApp once to check the link preview (title, description, image).
- [ ] Once a month: `pnpm audit`, and update Next.js when it has a security release.

## Clients' details and the law (the owner decides, before booking goes live)

This is a reading of public guidance, not legal advice. The Act itself (Data Protection Act, 2019) wasn't readable online when this
was written, so check these with the regulator, the Office of the Data Protection Commissioner ([odpc.go.ke](https://www.odpc.go.ke/faqs/)).

- [ ] **Must the shop register?** The regulator's FAQ exempts a business only if it earns under KSh 5 million a year AND has fewer
      than 10 employees. Some kinds must register whatever their size, including hospitality and health. A barbershop isn't
      named, but "spa" and "massage" come close enough to ask.
- [ ] **Read `/privacy` and agree with every line.** The text is `privacyCopy` in `lib/content.ts`.
- [ ] **12 months** is a suggestion (`KEEP_MONTHS` in `lib/content.ts`). The law wants details kept no longer than needed.
- [ ] Details are stored in the United States. The notice says so; ask whether the shop needs anything more for that.
- [ ] **If something leaks**: a [law firm's guide](https://cms.law/en/int/expert-guides/cms-expert-guide-to-data-protection-and-cyber-security-laws/kenya)
      says the regulator must be told within 72 hours. Reset every password, change `AUTH_SECRET` (signs everyone out), then report.
- [ ] A client asks to be deleted: open one of their bookings in the admin, "Remove details".

## 3. Manual QA the in-app browser can't do

- [ ] **Real Android phone (Chrome)** and **iPhone (Safari)**: full flow, including:
  - [ ] Book, add it to the calendar, open the private link, cancel. A provider sees it, takes it and marks it done.
  - [ ] "Copy link" and the M-Pesa till "Copy" put the text on the clipboard
  - [ ] "Call" opens the dialer; "Get directions" opens Maps
  - [ ] The mobile menu, gallery swipe, and booking drawer swipe-to-close feel right
- [ ] Desktop Safari and Firefox (Chrome done).
- [ ] **Reduced motion** (OS setting on): content shows instantly, reviews become a static grid, no pin/parallax.
- [ ] **Screen reader**: VoiceOver (iOS) and TalkBack (Android) through the booking flow.
- [ ] Keyboard only, from the skip link to "Book now".
