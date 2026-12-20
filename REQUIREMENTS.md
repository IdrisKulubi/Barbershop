# Barbershop website: requirements

> Simple, well-animated, premium. A one-page site for a Nairobi grooming lounge that makes
> people want to book, and makes booking take under a minute on a phone.

Companion docs: `DESIGN.md` (visual rules, source of truth) · `PLAN.md` (build order) · `AGENTS.md` (agent rules).

---

## 1. Goals

| # | Goal | Measured by |
| --- | --- | --- |
| G1 | Feel premium within 3 seconds of landing | Intro animation done < 1.6s; hero photo + headline visible at LCP |
| G2 | Make booking effortless | "Book a chair" reachable from every scroll position; booking request sent in ≤ 4 taps + typing name/phone |
| G3 | Show the craft | Real cuts in gallery + service cards; photos are the hero |
| G4 | Answer "where, when, how much" instantly | Prices in KSh, live "Open now" status, map link, WhatsApp/call buttons |
| G5 | Fast and accessible on Kenyan mobile | Lighthouse mobile: Performance ≥ 90, Accessibility 100, Best Practices ≥ 95, SEO 100 |

Non-goals (v1): online payment processing, accounts/logins, a CMS, a blog, multi-language.

## 2. Audience

- **Primary:** men 20–45 in Nairobi (Westlands, Kilimani, CBD, Karen) on mid-range Android phones, often on mobile data, often outdoors.
- **Secondary:** parents booking kids' cuts; corporate clients booking packages; first-time visitors arriving from Instagram/TikTok/Google Maps.
- **Behaviour:** discovers on social, checks prices and photos, books on WhatsApp. Trusts M-Pesa and WhatsApp more than web forms.

## 3. Inspiration and what we take from it

**Primary reference:** [DS Barbers (Made in Webflow)](https://webflow.com/made-in-webflow/website/ds-barbers-first-client-project-made-in-webflow) (live: ds-barbers.webflow.io).
We borrow its **information architecture**, not its look, copy or assets:

| DS Barbers has | We keep | We change |
| --- | --- | --- |
| Floating boxed nav bar | Floating nav concept | Pill-shaped, translucent Obsidian, hides on scroll down / returns on scroll up |
| Dark hero: giant wordmark, round logo, crossed razors, "Book now" | Big-name dark hero with one CTA | Instrument Serif headline, warm photo + scrim, brass pill CTA, masked line reveal |
| Vertical "Our socials" rail | Vertical socials rail (desktop) | Instagram, TikTok, WhatsApp (Kenyan channels) |
| Two split tiles: Haircuts / Shaves & Beard | Two big category tiles | Clip-path reveal on scroll, slow image zoom on hover |
| Service cards: image + price + duration + book | Service card grid | Real KSh prices (not "varies"), category filter, brass price, one-tap book |
| Heritage/about with cut-out barber chair | Story section with an object image | Parallax image, line-by-line text reveal |
| Big quote statement | A bold brand statement | Scroll-scrubbed word-by-word reveal |
| Masonry photo gallery | Gallery of real work | Parallax columns on desktop, swipe carousel on mobile |
| Location + hours + map | Location + hours | Live "Open now / Opens at 9am" (Africa/Nairobi), WhatsApp + call + directions |
| Footer with contacts | Footer | Giant wordmark that rises into view |

What we deliberately **don't** take: the red/white/blue barber pole, generic stock models, uppercase-everything type,
"price: varies" (hurts trust), the cookie-cutter Webflow layout. No copy, logo or images from DS Barbers are reused.

**Motion references (patterns, not copies):** award-site conventions seen across the
[Awwwards GSAP collection](https://www.awwwards.com/sites/gsap): masked line reveals, clip-path image reveals,
scrubbed text, parallax, infinite marquees, magnetic buttons, smooth inertial scroll.
[The Cutting District](https://webflow.com/made-in-webflow/website/the-cutting-district) is a second barbershop
reference for premium tone.

## 4. Site map

Single page (`/`) with anchored sections, plus utility routes:

| Route | Purpose |
| --- | --- |
| `/` | The site (sections below) |
| `/design-system` | Internal token/component reference (noindex). Already exists. |
| `/not-found` | Branded 404 with "Back home" + "Book a chair" |

### 4.1 Sections on `/` (in order)

| # | Section | Priority | Content | Key interaction / motion |
| --- | --- | --- | --- | --- |
| S0 | **Nav** | P0 | Logo/wordmark, Services · About · Gallery · Visit, Book button, theme toggle | Floating pill; hide on scroll-down, show on scroll-up; mobile → `Sheet` menu |
| S1 | **Hero** | P0 | Headline (`type-display`), one-line sub, Book + See prices, location/hours chip, socials rail | Intro timeline: image scale 1.12→1 + scrim fade, headline masked line reveal, CTAs fade-up, rail slides in |
| S2 | **Categories** | P0 | Two tiles: Cuts & fades · Shaves & beard (photo, title, "View services") | Clip-path reveal (inset → 0) on enter; hover: image scale 1.06, arrow nudges |
| S3 | **Marquee** | P1 | "Skin fades · Line-ups · Beard sculpting · Hot towel shaves · Kids' cuts ·" | Infinite GSAP ticker; slows on hover; direction follows scroll velocity |
| S4 | **Services & prices** | P0 | Cards: photo, name, duration, KSh price, Book. Filter: All · Cuts · Beard · Kids · Packages | Filter via `ToggleGroup` with Flip-free fade/stagger; cards stagger in on enter |
| S5 | **Our story** | P0 | Short story (≤ 80 words), founder/shop photo, 3 stats (years, cuts, rating) | Image parallax (yPercent −10→10, scrub); text lines reveal; stats count up once |
| S6 | **Statement** | P1 | One big sentence in brand voice, e.g. "A good cut changes how you walk into a room." | Words go 15% → 100% opacity scrubbed to scroll (pinned briefly on desktop) |
| S7 | **Gallery** | P0 | 8–12 real photos of work | Desktop: 3 columns moving at different parallax speeds. Mobile: `Carousel` with snap |
| S8 | **Barbers** | P1 | 3–4 barbers: photo, name, specialty, "Book with …" | Cards reveal; hover lifts photo and shows specialty |
| S9 | **Membership band** | P2 | Forest band (`dark bg-forest`), monthly plan, perks, CTA | Band clip reveal; perks stagger |
| S10 | **Reviews** | P1 | 3–6 Google reviews (name, stars, quote) | Slow auto marquee of cards, pauses on hover/focus |
| S11 | **Visit us** | P0 | Address, map button, hours table, live open status, WhatsApp, call, M-Pesa till number | "Open now" badge pulses once; rows stagger |
| S12 | **Footer** | P0 | Giant wordmark, nav, socials, contacts, © | Wordmark letters rise (SplitText chars) when footer enters |
| — | **Mobile book bar** | P0 | Sticky bottom bar: "Book a chair" + WhatsApp icon | Slides up after hero leaves viewport; hides when Visit section / footer visible |
| — | **Booking drawer** | P0 | See §5 | `Drawer` (mobile) / `Dialog` (≥ md) |

## 5. Booking (v1: WhatsApp-first, no backend)

Flow: **Service → Date → Time → Name & phone → Send**.

1. Open from any Book button (passes a preselected service when opened from a card).
2. Service: `ToggleGroup` of services with price + duration.
3. Date: `Calendar`, today → +30 days, closed days disabled.
4. Time: `ToggleGroup` of 30-min slots from opening hours (Africa/Nairobi), past slots disabled.
5. Name + phone (`Field` + `FieldLabel`, Kenyan phone validation: `07XX…`, `01XX…`, `+2547…`, `+2541…`).
6. "Send on WhatsApp" opens `https://wa.me/<shop number>?text=<prefilled, encoded message>` in a new tab.
   Fallback buttons: "Call instead" (`tel:`) and copy-to-clipboard of the message.
7. Toast: "Opening WhatsApp. We'll confirm your slot there."

Rules: no data stored by us; nothing sent anywhere except the user's own WhatsApp; no personal data in URLs other than the
wa.me message the user sends themselves. Payment is at the shop (cash, card, M-Pesa till shown in Visit section).

v2 (out of scope): real availability via a booking provider (e.g. Fresha/Booksy/Calendly embed or a small API), M-Pesa STK push deposit.

## 6. Content model

All content lives in typed data, not in JSX: `lib/content.ts`. Sections render from it, so the client's real content drops in without touching components.

```ts
type Service = { id: string; name: string; category: "cuts" | "beard" | "kids" | "packages";
  durationMin: number; priceKsh: number; description: string; image: ImageRef; popular?: boolean }
type Barber = { id: string; name: string; specialty: string; image: ImageRef; instagram?: string }
type Review = { name: string; rating: 1|2|3|4|5; text: string; source: "Google" }
type Hours = Record<"mon"|"tue"|"wed"|"thu"|"fri"|"sat"|"sun", { open: string; close: string } | null>
type Shop = { name: string; tagline: string; address: string; mapsUrl: string; phone: string;
  whatsapp: string; mpesaTill?: string; instagram?: string; tiktok?: string; hours: Hours; timezone: "Africa/Nairobi" }
```

### 6.1 Needed from the client (placeholders until received)

- [ ] Shop name, logo (SVG), short tagline
- [ ] 15–25 real photos (cuts, beards, shop interior, barbers). Shot in warm light; we'll grade to the palette
- [ ] Service list with real KSh prices and durations
- [ ] Barber names, specialties, photos (optional, for S8)
- [ ] Address, Google Maps link, opening hours, phone, WhatsApp number, M-Pesa till/paybill
- [ ] Instagram / TikTok handles, 3–6 real Google reviews (with permission)
- [ ] Story: when founded, by whom, what makes it different (we'll write it in brand voice)

Placeholder photos: free-licence Unsplash images (mostly Black clients and barbers, warm light), served from the Unsplash CDN, marked `placeholder: true` in `lib/content.ts` and replaced before launch. `listPlaceholders()` lists what's left.

## 7. Motion requirements (GSAP)

### 7.1 Stack

| Package | Why |
| --- | --- |
| `gsap` (3.13+, 100% free incl. plugins since 2025) | Core tweens, timelines |
| `@gsap/react` | `useGSAP()`: scoped, auto-cleaned animations in React |
| GSAP plugins: `ScrollTrigger`, `SplitText` | Scroll-linked animation; masked line/word/char reveals |
| `lenis` (`lenis/react`) | Smooth inertial scroll synced to ScrollTrigger (desktop/pointer devices) |

### 7.2 Motion principles

1. **Motion serves content.** Every animation either reveals content, shows hierarchy or confirms an action. No decoration loops (except the marquee).
2. **Calm, not busy.** One hero intro, then reveals on scroll. Max 2 things moving in a viewport at once.
3. **Fast in, never in the way.** Reveals 0.6–1.0s; intro ≤ 1.6s total; UI feedback ≤ 0.25s. Content is never blocked waiting for animation.
4. **Transform, opacity, clip-path only.** Never animate layout properties (width, height, top, margin).
5. **Same vocabulary everywhere.** Use the shared motion primitives (§7.4); no one-off timelines in sections unless the section needs a signature moment (hero, statement, footer).

### 7.3 Motion tokens (`lib/motion.ts`)

| Token | Value | Use |
| --- | --- | --- |
| `duration.fast` | 0.25s | Hover, press, toggles |
| `duration.base` | 0.6s | Small reveals (badges, buttons) |
| `duration.slow` | 0.9s | Text lines, cards |
| `duration.hero` | 1.2s | Hero image, section clip reveals |
| `ease.out` | `"expo.out"` | Reveals |
| `ease.inOut` | `"power3.inOut"` | Clip-paths, drawer, nav |
| `ease.soft` | `"power2.out"` | Hovers, counters |
| `stagger.text` | 0.08 | Lines/words |
| `stagger.items` | 0.06 | Cards, list rows |
| `distance.y` | 32px (24px mobile) | Fade-up offset |
| `start` | `"top 85%"` | Default ScrollTrigger start |

### 7.4 Motion primitives (`components/motion/*`)

| Component | Does | Notes |
| --- | --- | --- |
| `<SmoothScroll>` | Lenis root provider, synced to ScrollTrigger via `gsap.ticker` | `autoRaf: false`; `lenis.on("scroll", ScrollTrigger.update)`; `gsap.ticker.lagSmoothing(0)`; `anchors: true`; disabled for reduced motion. Native scroll on touch devices |
| `<SplitReveal as="h2">` | Masked line (or word) reveal of text | `SplitText.create(el, { type: "lines", mask: "lines", autoSplit: true, onSplit: self => tween })` |
| `<Reveal>` | Fade-up of children, optional stagger | Batch with `ScrollTrigger.batch` for grids |
| `<ClipReveal>` | Image/tile reveals via `clip-path: inset()` | Optional inner image scale 1.15 → 1 |
| `<Parallax speed={…}>` | yPercent scrub | Desktop only (matchMedia) |
| `<ScrubWords>` | Word opacity scrubbed to scroll | Statement section |
| `<Marquee>` | Infinite horizontal loop | Pauses when offscreen and on hover/focus; static row for reduced motion |
| `<Counter to={…}>` | Number counts up once | `tabular-nums`; final value in DOM for SEO/screen readers |
| `<Magnetic>` | Button follows the pointer slightly | Only `(pointer: fine)`; max 8px |

### 7.5 Motion rules (hard)

- All GSAP code runs client-side inside `useGSAP()` with a `scope` ref; never at module top level or during SSR.
- Plugins registered once in `lib/gsap.ts` (`"use client"`), imported from there everywhere.
- **Reduced motion:** wrap every setup in `gsap.matchMedia()` with `(prefers-reduced-motion: reduce)`; in that branch all content is shown instantly, no Lenis, no parallax, no marquee movement, no scrub.
- **No flash, no hidden content:** initial hidden states apply only when `html` has the `motion` class, which an inline head script adds when JS runs and reduced motion is off. Without JS, everything is visible.
- SplitText: always `autoSplit: true` (fonts + resize safe), animate inside `onSplit`, keep `aria` default (`"auto"`), never on text containing links.
- Mobile (< 768px): no pinning, no parallax, shorter distances (24px), fewer staggers. Lenis off on touch.
- Event handlers that animate use `contextSafe`. No `setInterval`; use timelines/ScrollTrigger.
- ScrollTrigger `markers` never committed. `ScrollTrigger.refresh()` after images/fonts that change layout.
- 60fps target on a mid-range Android (e.g. Samsung A-series). If a section drops frames, simplify it.

## 8. Non-functional requirements

### 8.1 Performance budgets (mobile, simulated 4G, mid-tier device)

| Metric | Budget |
| --- | --- |
| LCP | < 2.5s |
| CLS | < 0.05 |
| INP | < 200ms |
| Total JS (gzip) on `/` | ≤ 290KB (raised from 260KB in Phase 13, 2026-12-21; measured 282KB with every section built). Measured in Phase 1: React + Next.js baseline ≈ 125KB, GSAP + ScrollTrigger + SplitText + Lenis ≈ 54KB. Global providers must justify their weight (Toaster/Tooltip removed from layout: −35KB) |
| Hero image | < 200KB (AVIF/WebP via `next/image`, `priority`, proper `sizes`) |
| Total page weight (first load) | < 1.2MB |

### 8.2 Accessibility (WCAG 2.2 AA minimum)

Per `DESIGN.md` §6, plus: skip-to-content link; focus never trapped by Lenis; drawer/dialog focus management (from Base UI);
marquee and auto-moving reviews pausable (hover/focus + reduced motion); all animated text remains real, selectable text in the DOM.

### 8.3 SEO and sharing

- `metadata` per route, Open Graph + Twitter image (generated with `next/og` in brand colours).
- JSON-LD `HairSalon` / `LocalBusiness`: name, address, geo, phone, openingHours, priceRange, sameAs (socials).
- `sitemap.ts`, `robots.ts`; `/design-system` noindex.
- Copy targets local search: "barber in Westlands", "skin fade Nairobi" (adjust to real location).

### 8.4 Browser/device support

Last 2 versions of Chrome (Android + desktop), Safari (iOS 16+), Edge, Firefox, Samsung Internet. Test widths: 360, 375, 414, 768, 1024, 1280, 1440.

### 8.5 Privacy

No analytics or cookies in v1 (so no consent banner). If analytics is added later, use a cookieless option (e.g. Vercel Analytics / Plausible).

## 9. Tech constraints

- Next.js 16 App Router, RSC by default; client components only for motion, theme, booking.
  **Read `node_modules/next/dist/docs/` before using a Next API** (this version differs from older docs).
- shadcn/ui `base-luma` (Base UI): use `render`, not `asChild`.
- Styling only via tokens in `app/globals.css` per `DESIGN.md`.
- Deploy: Vercel (preview per branch). Domain from client.

## 10. Acceptance criteria (launch checklist)

- [ ] All P0 sections built from `lib/content.ts` with the client's real content; no `placeholder: true` left
- [ ] Booking flow produces a correct WhatsApp message for every service; call + copy fallbacks work
- [ ] "Open now" status correct for Africa/Nairobi across a day boundary
- [ ] Lighthouse mobile budgets in §1 G5 and §8.1 met on the production URL
- [ ] Reduced motion: every section readable and static; no Lenis
- [ ] JS disabled: every section visible and readable
- [ ] Keyboard: whole page and booking flow usable; focus always visible
- [ ] Dark + light themes both correct; 360px width with no horizontal scroll
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm build` pass
- [ ] Client sign-off
