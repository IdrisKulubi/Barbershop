# Launch checklist

What's left before the site goes live, and who does it. Phase 13 of `PLAN.md`; QA results are there.
Tick items as they're done.

## 1. Client content (blocks launch)

Everything marked `placeholder: true` in `lib/content.ts`. `listPlaceholders()` lists what's left.
Content only: no component changes needed.

- [ ] **Shop details** (`shop`): real name, address, Google Maps link, phone, WhatsApp number, M-Pesa till,
      Instagram / TikTok, opening hours, founding year. The booking flow sends to `shop.whatsapp`, so until
      this is real, **booking messages go nowhere**.
- [ ] **Logo** (SVG). Then replace the placeholder initial in `app/icon.tsx` and `app/apple-icon.tsx`.
- [ ] **Services**: real list, KSh prices and durations (`services`).
- [ ] **Photos**: 15–25 real photos (cuts, beards, interior, barbers): hero, category tiles, service cards,
      story, gallery (9–12), visit, barbers. Keep the hero under ~200KB (it's capped at 1600w q45 already).
- [ ] **Barbers**: names, specialties, portraits (`barbers`).
- [ ] **Reviews**: 3–6 real Google reviews, **with the reviewers' permission** (`reviews`; currently sample text).
- [ ] **Story**: founding, who, what's different, and the three stats (`story`).
- [ ] **Copy review** in brand voice (DESIGN.md §8), especially SEO title/description in `seo`, which name
      Westlands: change if the shop is elsewhere.
- [ ] Membership band (Phase 9, P2): only if the shop sells memberships.

## 2. Deploy (Idris)

- [ ] Create the Vercel project from the GitHub repo; preview deploys per branch.
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the final domain (sitemap, canonical, Open Graph URLs use it).
- [ ] Connect the domain; check HTTPS and `www` → apex (or the reverse) redirect.
- [ ] Lighthouse (mobile) on the Vercel preview against REQUIREMENTS §8.1: LCP < 2.5s, CLS < 0.05, INP < 200ms.
- [ ] Google Search Console: verify the domain, submit `/sitemap.xml`.
- [ ] Rich Results Test on the live URL (HairSalon JSON-LD).
- [ ] Google Business Profile: set the website link.
- [ ] Share the URL in WhatsApp once to check the link preview (title, description, image).

## 3. Manual QA the in-app browser can't do

- [ ] **Real Android phone (Chrome)** and **iPhone (Safari)**: full flow, including:
  - [ ] "Send on WhatsApp" opens WhatsApp with the message filled in
  - [ ] "Copy message" and the M-Pesa till "Copy" put the text on the clipboard
  - [ ] "Call" opens the dialer; "Get directions" opens Maps
  - [ ] The mobile menu, gallery swipe, and booking drawer swipe-to-close feel right
- [ ] Desktop Safari and Firefox (Chrome done).
- [ ] **Reduced motion** (OS setting on): content shows instantly, reviews become a static grid, no pin/parallax.
- [ ] **Screen reader**: VoiceOver (iOS) and TalkBack (Android) through the booking flow.
- [ ] Keyboard only, from the skip link to "Send on WhatsApp".
