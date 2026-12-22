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
- [ ] **Prices and durations** (`priceKsh`, `durationMin`). Until then cards say "Ask for price".
- [ ] Is 0702 464 544 on WhatsApp? Bookings go there.
- [ ] Is the service list right and complete? Shaves, beard trims and fades are read from the logo and videos.
- [ ] Who does what (`specialty` per person), and that everyone is happy to have their photo online.
- [ ] Clients and staff in the Instagram stills are OK with being on the website.
- [ ] Google Maps link of the shop (now a search for the Equity Bank landmark) and the M-Pesa till.
- [ ] A large landscape photo for the hero, plus own photos for kids' cut, massage and facials (now stock, African clients).
- [ ] 3–6 real Google reviews, with permission. The section is hidden until there are some.
- [ ] Real numbers for the About section (years open, rating). Hidden until then.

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
