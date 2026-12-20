# Barbershop website: build plan

We build in small phases. **One phase per working session, one commit (or a few) per phase, then you review in the browser
before we move on.** Each phase lists what gets built, its motion spec, and how we know it's done.

Read first: `DESIGN.md` (look) → `REQUIREMENTS.md` (what) → this file (order).

Status key: ☐ not started · ◐ in progress · ☑ done

| Phase | Name | Status |
| --- | --- | --- |
| 0 | Project setup, tokens, DESIGN.md | ☑ |
| 1 | Motion foundation (GSAP + Lenis + primitives) | ☑ |
| 2 | Content model + placeholder assets | ☑ |
| 3 | Shell: nav, mobile menu, footer, mobile book bar | ☑ |
| 4 | Hero + intro timeline | ☐ |
| 5 | Categories + marquee | ☐ |
| 6 | Services & prices | ☐ |
| 7 | Story + statement | ☐ |
| 8 | Gallery | ☐ |
| 9 | Barbers, reviews, membership (P1/P2) | ☐ |
| 10 | Visit us (hours, live status, contacts) | ☐ |
| 11 | Booking drawer (WhatsApp) | ☐ |
| 12 | SEO, metadata, OG image, 404 | ☐ |
| 13 | QA, performance, accessibility, launch | ☐ |

---

## Phase 0: Setup ☑

Done: Next.js 16 + shadcn `base-luma` + 30 components, palette in `app/globals.css`, Inter + Instrument Serif,
44px controls, `DESIGN.md`, `AGENTS.md`, `/design-system` page. Branch `setup/design-system`.

## Phase 1: Motion foundation

**Build**
- `pnpm add gsap @gsap/react lenis`
- `lib/gsap.ts` (`"use client"`): import + `gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)`; set `gsap.defaults({ ease: "expo.out", duration: 0.9 })`; export everything from here.
- `lib/motion.ts`: tokens from REQUIREMENTS §7.3.
- `app/layout.tsx`: inline head script that adds `motion` to `<html>` when JS runs and `prefers-reduced-motion` is not `reduce`.
- `app/globals.css`: `.motion [data-reveal] { visibility: hidden }` style initial states (GSAP uses `autoAlpha` to show).
- `components/motion/smooth-scroll.tsx`: `ReactLenis root` with `autoRaf: false`, driven by `gsap.ticker.add(t => lenis.raf(t * 1000))`,
  `lenis.on("scroll", ScrollTrigger.update)`, `gsap.ticker.lagSmoothing(0)`, `anchors: true`, `import "lenis/dist/lenis.css"`.
  Skip on reduced motion and on `(pointer: coarse)`.
- Primitives in `components/motion/`: `split-reveal`, `reveal`, `clip-reveal`, `parallax`, `scrub-words`, `marquee`, `counter`, `magnetic`.
  Each: `useGSAP` with `scope`, `gsap.matchMedia()` branches for desktop / mobile / reduced motion.
- Add a "Motion" section to `/design-system` that demos every primitive.
- Keep `lib/motion.ts` in sync with the motion tokens in `DESIGN.md` §11 (written in Phase 0).

**Done when**
- [x] Every primitive works on `/design-system` (browser-checked: reveals, clip, parallax, scrub, marquee moving, counters, magnetic offset)
- [ ] Reduced motion (DevTools → Rendering → emulate `prefers-reduced-motion: reduce`) shows everything instantly, no smooth scroll.
      Code path in place in every primitive + Lenis disabled; **still needs one manual check** (the browser pane can't emulate it)
- [x] JS disabled shows all content (server HTML has no `motion` class; CSS hides only under `.motion`)
- [x] No hydration warnings, no console errors; typecheck + lint + build pass
- [x] Mobile 375px: native scroll (no Lenis), no horizontal overflow
- [x] Bundle check: `/` = **247KB gzip** JS (React/Next ≈ 125KB, GSAP+plugins+Lenis ≈ 54KB). Toaster + TooltipProvider moved out of the root layout (−35KB)

**Built:** `lib/gsap.ts`, `lib/motion.ts`, `lib/use-motion.ts` (useGSAP + matchMedia wrapper: the one way to write an animation),
`components/motion/*` (SmoothScroll + 8 primitives, barrel `components/motion/index.ts`), motion head script + `.motion [data-reveal]` CSS with a 4s failsafe,
Motion demo at `/design-system`.

## Phase 2: Content model + placeholders ☑

**Built**
- `lib/content.ts`: typed `shop`, `services` (11, real-feeling Nairobi KSh prices), `serviceCategories`, `story` + `stats`,
  `statement`, `gallery` (12), `barbers` (3), `reviews` (SAMPLE text only), `nav`, `marqueeItems`, `photos`, and `listPlaceholders()`.
- `lib/format.ts`: `formatKsh` (`KSh 1,500`, non-breaking space), `formatDuration`, `formatTime` (`9pm`, `8:30am`), `formatPhone`.
- `lib/hours.ts`: `getOpenStatus(now, hours, "Africa/Nairobi")` + `zonedNow`, `DAYS`, `DAY_LABEL`.
- Vitest (`pnpm test`): 12 tests for hours (timezone, open/close boundaries, closed day, weekend → Monday) and formatting.
- `components/site/photo.tsx`: `<Photo image={…}>`, the only way to render a content photo. Unsplash placeholders use their CDN
  (resized, AVIF/WebP, q=60) instead of being downloaded into `public/`; client photos in `public/` go through the Next optimizer.
- `components/site/open-status.tsx`: live "Open now · until 9pm" badge (client-side, ticks each minute, reserves width before hydration).
- `next.config.ts`: `images.formats` avif/webp, `qualities: [60, 75]` (required in Next 16), Unsplash `remotePatterns`.
- `/design-system` → "Content" section: shop, hours, price list, every photo (26), and the outstanding placeholder list.
- Home placeholder now reads from content (hero photo, area, live status, tagline).

**Done when**
- [x] Changing a price in `lib/content.ts` is the only edit needed to update it everywhere
- [x] Open-status correct for: before opening, at open, at close, after close, closed day, Saturday → Monday (unit tests)
- [x] All 26 photos load (browser-checked); thumbnails ≈ 14KB each

**Notes for later phases**
- Next 16: `priority` on `<Image>` is deprecated → use `preload`.
- Hero photo via Unsplash: 157KB at 1080w (OK), **339KB at 1920w (over the 200KB budget)**. Phase 4: use `quality={50}` and/or cap `sizes` for the hero.
- Reviews are sample text and the shop name "Kinyozi Lounge", phone and till are placeholders. `listPlaceholders()` must return `[]` before launch.

## Phase 3: Shell ☑

**Built**
- `components/site/header.tsx`: floating pill (`bg-background/85 backdrop-blur-md border`), shop name, anchor links, `ThemeToggle`, Book.
  Desktop Book is `outline` while the hero (which has its own brass Book) is on screen, brass after: one brass button per viewport.
  Mobile: menu button → full-width `Sheet` (title "Menu"), big serif links staggered in, open status and Book at the bottom.
  A tapped menu link closes the sheet first, then scrolls (`onOpenChangeComplete` → `lib/scroll.ts`) so the scroll lock can't eat it.
- `components/site/footer.tsx`: always dark (`dark` class), closing line + status + Book, Explore / Visit / Contact columns,
  giant `type-wordmark` shop name (new utility, documented in DESIGN.md §2), copyright and payment line.
- `components/site/mobile-book-bar.tsx`: Book + WhatsApp, `< md` only, safe-area padding.
- `components/booking/book-button.tsx`: every Book action goes through it. For now it links to `#services`; Phase 11 swaps it for the drawer.
- Skip link in `app/layout.tsx`, `<main id="main" tabIndex={-1}>`, section shells with ids on the home page.

**Motion**
- Header hides on scroll down past 120px (`yPercent -160`), returns on scroll up, at the top, and on `focusin`.
- Book bar: shown from the hero's bottom (80%) until Visit's top reaches the screen; one position check per scroll update,
  so jumps (anchor links, End key) can't skip a state. Hidden = `autoAlpha 0`, so it leaves the tab order.
- Footer wordmark: `SplitReveal` by chars (mask), once.

**Done when**
- [x] Anchors scroll smoothly (Lenis) on desktop, natively on mobile; focus moves to the section
- [x] Keyboard: skip link shows on focus and lands on main; Sheet focuses Close on open and returns focus
- [x] Book bar hidden over hero, shown mid-page, hidden at Visit/footer, back again when scrolling up (375px)
- [x] No horizontal scroll at 375px; dark and light checked; no console errors; build passes

**Gotcha (for every later phase)**
- `useMotion`/`useGSAP` scopes selector strings to the component: `trigger: "#hero"` inside the header finds nothing.
  Pass elements (`document.getElementById("hero")`) for anything outside the component.
- A hidden browser pane pauses requestAnimationFrame, so GSAP tweens freeze mid-way there. Test motion with the pane visible.

## Phase 4: Hero (signature moment #1)

**Build**
- Full-viewport (`min-h-svh`) section: photo (`<Photo preload>`, warm grade, keep ≤ 200KB at desktop width), bottom scrim, eyebrow (location · open status chip),
  `type-display` headline, sub line, Book (primary) + See prices (outline), vertical socials rail (≥ lg), scroll cue.

**Motion (intro timeline, total ≤ 1.6s, starts on first paint)**
1. 0.0s: image `scale: 1.12 → 1`, 1.6s, `expo.out`; scrim `autoAlpha 0 → 1`.
2. 0.2s: headline lines masked reveal `yPercent: 100 → 0`, stagger 0.1.
3. 0.6s: sub line + CTAs fade-up (stagger 0.08).
4. 0.8s: socials rail slides in from left; scroll cue starts a gentle loop (paused for reduced motion).
- On scroll: image parallax `yPercent 0 → 15` and headline `autoAlpha → 0.2` (desktop, scrub).
- Book button wrapped in `<Magnetic>` (pointer: fine only).

**Done when**
- [ ] LCP element is the hero image or headline and LCP < 2.5s (Lighthouse mobile)
- [ ] No layout shift during the intro (CLS ≈ 0)
- [ ] Headline readable immediately with reduced motion / no JS

## Phase 5: Categories + marquee

**Build**
- Two tiles side by side (stacked on mobile): Cuts & fades, Shaves & beard. Photo, `type-headline` title, "View services →" link that scrolls to Services and sets the filter.
- Marquee strip of services separated by a small brass scissors icon (`text-brand`).

**Motion**
- Tiles: `ClipReveal` `clip-path: inset(12% 12% 12% 12% round 26px) → inset(0 round 26px)`, inner image `scale 1.15 → 1`, scrub off, once.
- Hover: image `scale 1.06` (0.6s, `power2.out`), arrow `x: 4`.
- Marquee: `xPercent -50` infinite loop on duplicated content; `timeScale` follows scroll velocity (clamped); pauses offscreen.

## Phase 6: Services & prices

**Build**
- `type-headline` heading + `ToggleGroup` filter (All · Cuts · Beard · Kids · Packages).
- Grid of `Card`s: image (`AspectRatio 4/3`), `CardTitle`, duration (`Clock` icon + text), price `type-price text-brand`, Book button → opens booking drawer with service preselected.
- "Popular" `Badge` on max one item per category.

**Motion**
- Cards: `ScrollTrigger.batch` fade-up, stagger 0.06.
- Filter change: outgoing cards fade (0.2s), incoming stagger in (0.06). No layout jump (grid stays mounted).

**Done when**
- [ ] Filter works by keyboard; selected state is not color-only (pressed style + `aria-pressed`)

## Phase 7: Story + statement (signature moment #2)

**Build**
- Story: two columns: tall photo / text (`type-headline`, ≤ 80 words, 3 stats with `<Counter>`).
- Statement: one sentence in `type-display`-sized serif, centred, generous space.

**Motion**
- Story photo `<Parallax speed={0.15}>`; text `SplitReveal` lines; counters run once on enter.
- Statement `<ScrubWords>`: each word `opacity 0.15 → 1` scrubbed from `top 80%` to `bottom 60%`. Desktop: section pinned for ~60vh. Mobile: no pin, shorter scrub.

## Phase 8: Gallery

**Build**
- Heading + 3-column masonry (desktop) of 9–12 images; `Carousel` (mobile) with snap and dots; every image has real `alt`.
- Optional: tap opens `Dialog` lightbox (with `DialogTitle` = image alt).

**Motion**
- Desktop: columns move at different speeds (`yPercent` −8 / 0 / +8, scrub). Images clip-reveal as they enter.
- Mobile: no scroll animation; carousel only.

## Phase 9: Barbers, reviews, membership (P1/P2)

- Barbers: 3–4 cards, hover reveals specialty; "Book with Kevin" opens drawer preselected.
- Reviews: slow marquee of review cards; pauses on hover/focus; static grid for reduced motion. Stars with text ("5 out of 5").
- Membership band (`dark bg-forest`): plan, perks list, CTA. Band clip reveal, perks stagger.
- Ship P1 now; P2 (membership) only if the client offers memberships.

## Phase 10: Visit us

**Build**
- Address + "Get directions" (Google Maps URL), hours table (today highlighted with `text-brand` + "Today" label), live status `Badge`
  from `getOpenStatus`, WhatsApp (`wa.me`), call (`tel:`), M-Pesa till displayed with copy button.
- Static map image or styled block (no heavy embedded map iframe on first load; load iframe on tap if wanted).

**Motion**
- Rows stagger in; status badge pulses once (scale 1 → 1.06 → 1).

## Phase 11: Booking drawer

**Build** (REQUIREMENTS §5)
- `components/booking/booking-provider.tsx`: context with `open(serviceId?)` so any Book button can open it.
- Mount `<Toaster />` here, lazily (`next/dynamic`), not in the root layout (bundle budget).
- `Drawer` on mobile / `Dialog` on ≥ md; steps: Service → Date (`Calendar`) → Time (`ToggleGroup`) → Details (`Field`s) → Review & "Send on WhatsApp".
- Build the message, `encodeURIComponent`, open `wa.me`. Fallbacks: Call, Copy message. Toast on send.
- Validation with visible text errors + `aria-invalid`; Kenyan phone formats.

**Motion**
- Step transitions: slide/fade 0.25s (`power3.inOut`); progress indicator animates width via `scaleX`.

**Done when**
- [ ] Every service → correct message; closed days and past slots disabled; works with keyboard and screen reader

## Phase 12: SEO and polish

- `metadata` + `viewport` per route, `opengraph-image.tsx` (`next/og`, Obsidian + brass + serif headline).
- JSON-LD `HairSalon` in the page from `lib/content.ts`.
- `app/sitemap.ts`, `app/robots.ts`, branded `not-found.tsx`, favicon/app icons from logo.

## Phase 13: QA and launch

- Lighthouse mobile on Vercel preview: meet REQUIREMENTS §8.1 budgets; fix regressions.
- Test matrix: Chrome Android (real device if possible), iOS Safari, desktop Chrome/Safari/Firefox; widths 360–1440.
- Reduced motion, JS-off, keyboard-only, screen reader (TalkBack/VoiceOver) passes.
- Replace all placeholders with client content; final copy review in brand voice.
- Deploy to Vercel, connect domain, submit sitemap in Google Search Console, update Google Business Profile link.

---

## Working agreement

- Before each phase: re-read `DESIGN.md` + this phase. After it: run typecheck, lint, check `/` in the browser (dark, light, 375px,
  reduced motion), update the status table above, commit with a clear message.
- Animation ideas that aren't in this plan go in "Parking lot" below, not into the code.

## Parking lot

- Page-load preloader with counter (rejected for v1: costs time on slow data)
- Custom cursor (rejected for v1: no value on touch, which is most users)
- Ambient shop sound toggle (idea from The Cutting District; v2 maybe)
- Real-time availability + M-Pesa deposit (v2)
