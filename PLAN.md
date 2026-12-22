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
| 4 | Hero + intro timeline | ☑ |
| 5 | Categories + marquee | ☑ |
| 6 | Services & prices | ☑ |
| 7 | Story + statement | ☑ |
| 8 | Gallery | ☑ |
| 9 | Barbers, reviews, membership (P1/P2) | ☑ |
| 10 | Visit us (hours, live status, contacts) | ☑ |
| 11 | Booking drawer (WhatsApp) | ☑ |
| 12 | SEO, metadata, OG image, 404 | ☑ |
| 13 | QA, performance, accessibility, launch | ☐ |
| 14–20 | Booking system: Neon, provider and admin dashboards (see `BOOKING-PLAN.md`) | ☐ |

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
- Real shop since 2026-12-22: Alpha King, Kasarani. What it still has to confirm is in `LAUNCH.md` §1. `listPlaceholders()` must return `[]` before launch.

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

## Phase 4: Hero (signature moment #1) ☑

**Built**
- `components/site/hero.tsx`: full-viewport, always dark. Photo (`<Photo preload quality={45} maxWidth={1600}>`), bottom scrim,
  eyebrow (area · live open status), `type-display` headline, sub line, Book (brass, in `<Magnetic>`) + See prices (outline),
  vertical socials rail (≥ lg, right edge), scroll cue (≥ md). Copy in `lib/content.ts` → `hero`.
- `<Photo maxWidth>`: caps the fetched width. Hero at 1600w/q45 ≈ 187KB (1920w is 233KB even at q45). Phones get 640–750w ≈ 55–75KB.

**Motion**
- **Intro is CSS keyframes, not GSAP** (globals.css "Hero intro", under `.motion`). It starts on first paint, so the headline
  and Book button never wait for JS to download/hydrate on slow mobile data. Photo 1.12 → 1 (1.6s), headline rises through a
  clip-path mask (0.2s), eyebrow/sub/actions fade up (0.6s, 0.08 stagger), rail + cue (0.8s). Settled by ≈ 1.4s.
  Departure from the original plan: no SplitText per-line stagger and no scrim fade (both needed JS before the first frame).
- GSAP (`useMotion`): scroll-cue loop (paused off screen, off for reduced motion); desktop only: photo parallax
  `yPercent 0 → 15` and copy `opacity → 0.2`, both scrubbed.

**Done when**
- [x] LCP element is the headline: 232ms on localhost desktop (was 1.09s with the JS-driven reveal). Lighthouse mobile run: Phase 12
- [x] No layout shift during the intro (CLS 0 measured)
- [x] Headline readable immediately with reduced motion / no JS (no `.motion` class → no animation; server HTML has none)
- [x] 375px: no horizontal scroll, rail and cue hidden, Book bar takes over below the hero

## Phase 5: Categories + marquee ☑

**Built**
- `components/site/categories.tsx` (S2): section intro (eyebrow + `SplitReveal` headline) and two photo tiles,
  Cuts & fades / Shaves & beard. Each tile is one link (concise `aria-label`) showing "From KSh …" (`fromPrice()`, computed
  from the price list), title, blurb and "View services →". Tiles are fixed-tone dark over photo + scrim in both themes.
- Clicking a tile calls `setServiceFilter(category)` (`lib/service-filter.ts`, a tiny store with tests) and the anchor scrolls
  to `#services`. **Phase 6 reads it** with `useSyncExternalStore(subscribeServiceFilter, getServiceFilter, () => "all")`.
- `components/site/services-marquee.tsx` (S3): serif strip of `marqueeItems`, brass scissors between, hairline top/bottom.
- Content: `categoriesIntro`, `categoryTiles`, `fromPrice()` in `lib/content.ts` (+ `content.test.ts`).

**Motion**
- Tiles: `ClipReveal` (inset 12% desktop / 6% mobile → 0, inner zoom 1.15 → 1), second tile 0.12s later, once.
- Hover/focus: photo `scale 1.06` via CSS `scale` on a nested layer (so it never fights GSAP's transform), arrow nudges 4px.
- Marquee: existing `Marquee` primitive (36s loop, scroll-velocity boost, pauses offscreen/hover/focus, static for reduced motion).

**Done when**
- [x] Tile click scrolls to Services and sets the filter (store unit-tested; filter UI arrives in Phase 6)
- [x] Hover zoom only on the hovered tile; marquee runs and reacts to scroll
- [x] 375px: tiles stack, no horizontal scroll; light mode keeps tiles dark and the scissors turn Bronze

## Phase 6: Services & prices ☑

**Built**
- `components/site/services.tsx` (S4, `#services`): eyebrow + `SplitReveal` headline ("Clear prices. No surprises."),
  `ToggleGroup` filter (All · Cuts · Beard · Kids · Packages, outline chips, 44px), grid of luma `Card`s
  (1 / 2 / 3 columns): 4:3 photo, "Popular" `Badge` (secondary, not brass), `h3.type-title` name, description,
  price `type-price text-brand`, duration with clock icon, outline "Book" (`BookButton serviceId`, `aria-label="Book …"`).
  Payment note under the grid. Copy in `servicesIntro`.
- Filter state is the shared store from Phase 5, so the category tiles land here pre-filtered.
- Tests: at most one Popular per category; unique service ids.

**Motion**
- Cards: `ScrollTrigger.batch` fade-up, stagger 0.06, once (cards already scrolled past just appear).
- Filter change: visible cards fade out (0.2s), list re-renders, `useMotion` re-runs on `[filter]` so the new cards stagger in.
  Reduced motion: instant swap.

**Done when**
- [x] Filter works by keyboard (arrows move, Space/Enter selects); selected chip has a check mark + `aria-pressed`, not colour alone
- [x] A polite live region announces "N services shown"
- [x] Category tile → Services with that filter selected
- [x] 375px: chips wrap, one column, no horizontal scroll; dark and light checked

**Notes**
- `CardTitle` sets `text-base`, which beats `type-title`; put an `h3.type-title` inside it instead.
- DESIGN.md §3 allows the luma Card's subtle ring + `shadow-md`; no change to `components/ui/card.tsx`.

## Phase 7: Story + statement (signature moment #2) ☑

**Built**
- `components/site/story.tsx` (S5, `#story`): tall 4:5 photo (`photos.storyInterior`) beside eyebrow, `SplitReveal` heading,
  two short paragraphs (`Reveal` stagger) and three `<Counter>` stats in a `<dl>` (10+ years, 48,000+ cuts, 4.9★).
- `components/site/statement.tsx` (S6): one sentence in the new `type-statement` utility (serif, clamp 40→80px, documented in
  DESIGN.md §2; `type-display` stays the page's one h1). Section is `min-h-svh` on desktop, `70svh` on mobile.

**Motion**
- Story photo: `ClipReveal` frame + `<Parallax speed={0.12}>` on an image layer 140% tall, offset 20% up
  (measured: the layer always overlaps the frame, ≥ 19px at the extremes). Speed lowered from 0.15 so edges never show.
- Counters run once on enter; the final value is in the HTML and an sr-only copy.
- Statement: `ScrubWords` words 0.15 → 1. Desktop pins the **whole section** for 60vh of scroll (the next section can't
  slide under it); mobile scrubs without a pin; reduced motion shows the sentence whole.
- `ScrubWords` changed: with `pin`, it pins the enclosing `<section>` from `top top` instead of the text itself.

**Done when**
- [x] Desktop: section holds at the top while the words fill, Gallery stays below until release (measured)
- [x] Counters end on their final values; screen readers get the final value only
- [x] 375px: no pin, no horizontal scroll; light mode checked

## Phase 8: Gallery ☑

**Built**
- `components/site/gallery.tsx` (S7, `#gallery`): eyebrow + `SplitReveal` heading ("Fresh off the chair."), outline
  "More on Instagram" link. Desktop (md+): 3 masonry columns (aspect 4:5 / 1:1 / 3:4 cycling, middle column offset).
  Mobile: `Carousel` (5/6-width slides, snap) with Previous / "n / 9" (polite live region) / Next, all 44px.
- Gallery trimmed to 9 photos: the hero and both category-tile photos were removed (already on the page).
  Test: 9–12 photos, unique, none repeated from hero/tiles, real alt text. Copy in `galleryIntro`.
- Lightbox (optional in the plan): skipped for now. Parking lot.

**Motion**
- Desktop: each image `ClipReveal`; outer columns drift −8% / +8% (scrubbed), middle still. Mobile: none.

**Done when**
- [x] Desktop drift + clip reveals work; 375px carousel works by tap and keyboard; no horizontal scroll; light checked
- [x] Crossing the 768px breakpoint (rotate a tablet) throws no errors and rebuilds every animation (pin included)

**Bug found and fixed (affects every phase)**
- Crossing 768px crashed ScrollTrigger (`Cannot read properties of undefined (reading 'end')`) and left the Statement
  unpinned. Cause: `ClipReveal` created ScrollTriggers on images inside the `display:none` desktop gallery on mobile
  (start/end 0), which breaks ScrollTrigger's refresh when other triggers are created.
  Fixes: `ClipReveal` skips elements that aren't rendered (`getClientRects().length === 0`); `useMotion` rebuilds one
  frame after a media change instead of mid-cascade. Rule added to DESIGN.md §11.

## Phase 9: Barbers, reviews, membership (P1/P2) ☑ (P1 shipped; membership deferred)

**Built**
- `components/site/barbers.tsx` (S8, `#barbers`): 3 barbers (3:4 photo, name, specialty, outline "Book with Kevin").
  `BookButton` gained `barberId` (`data-barber`) so the Phase 11 drawer can preselect the barber.
  Specialty sits on the photo: on a mouse it slides in on hover/focus and the photo lifts; on touch it is always shown.
- `components/site/reviews.tsx` (S10, `#reviews`): slow `Marquee` (60s, no scroll boost) of review cards; pauses on
  hover/focus/offscreen. Stars in brass with sr-only "5 out of 5 stars". Reduced motion: a static grid instead.
- Copy in `barbersIntro` / `reviewsIntro`. DESIGN.md §1 brass list now includes filled rating stars.
- **Reviews are still sample text** (`placeholder: true`). Must be replaced with real Google reviews, with permission,
  before launch.
- Membership band (P2): **not built**. Only if the client offers memberships (open question for the client).

**Motion**
- Barbers: staggered `Reveal`. Reviews: marquee. No new bespoke timelines.

**Done when**
- [x] Desktop 3-col / 375px 1-col, no horizontal scroll, Book buttons 44px, light checked
- [x] Marquee moves, pauses on hover/focus; stars have text
- [ ] Reduced-motion static grid: built with `motion-reduce:`, not yet checked in DevTools (same open item as Phase 1)

**Bug found and fixed (affects every phase)**
- The breakpoint crash came back when the page was scrolled past "play once" reveals. Cause: `once: true` triggers
  kill themselves inside ScrollTrigger's refresh loop, shrinking its trigger list mid-loop. All primitives now use
  `toggleActions: "play none none none"`; the Services batch dropped `once`. Rule 9 in DESIGN.md §11 updated.
  Verified: scrolled to the bottom, crossed 768px twice, no errors, pin and reveals intact.

## Phase 10: Visit us ☑

**Built**
- `components/site/visit.tsx` (S11, `#visit`), replacing the last section shell (`upcoming` removed from `app/page.tsx`).
  - Left: heading + shop photo (`photos.shopFloor`) with the address and an outline "Get directions" (Google Maps,
    new tab, sr-only "opens Google Maps"). No map iframe, to save data.
  - Right: "Opening hours" with a live `OpenStatus` badge; 7 rows, today in `text-brand` plus a "Today" badge
    (client-only; shown after hydration). "Talk to us": WhatsApp + call (`tel:`). M-Pesa till card with a Copy
    button (aria-label and a polite live region announce "Till number copied").
- `OpenStatus` now also exports `useOpenStatus()`. Copy in `visitIntro`.
- "Get directions" is outline, not brass: the header's "Book a chair" is already the brass button in this viewport.

**Motion**
- Hours rows and contact buttons stagger in (`Reveal`); the status badge pulses once (1 → 1.06 → 1).

**Done when**
- [x] Desktop 2-col / 375px 1-col, no horizontal scroll, all actions 44px, light checked; mobile book bar hides here
- [ ] Copy-to-clipboard: wired, but the in-app browser blocks the clipboard, so check on a real phone

**Bugs found and fixed (affect every phase)**
- Reveals now use `toggleActions: "play complete none none"`: jumping past one (anchor link, fast fling) finishes it
  instead of leaving it hidden.
- `Reveal` uses `fromTo` with explicit end values. `from` read Button's mid-transition opacity (0) when the reveal was
  rebuilt (React dev double-effects, breakpoint change), so buttons "revealed" to invisible.

## Phase 11: Booking drawer ☑

**Built** (REQUIREMENTS §5)
- `lib/booking.ts` + tests (21 new): shop-timezone dates (`shopToday`, `dayOfKey`, `addDays`), `isBookableDay`
  (today → +30 days, open days only), `slotsFor` (30-min starts until the service still fits; today's slots within
  30 min of now disabled), `normalizeKenyanPhone` (07/01/+2547/+2541/2547…, spaces/dashes), `buildBookingMessage`,
  `whatsappLink`.
- `components/booking/booking-provider.tsx`: `BookingProvider` + `useBooking().open({ serviceId, barberId, opener })`.
  The flow (`booking-dialog.tsx`: Dialog/Drawer, Calendar, sonner `Toaster`) is `next/dynamic`, downloaded on first tap.
- `BookButton` is now a client component that opens the flow (preselecting service/barber) and still links to
  `#services` without JS or outside the provider (/design-system). Mobile menu Book closes the sheet and opens it.
- Flow: Service (+ optional barber) → Date (`Calendar`, 44px days, closed/past/out-of-window disabled) → Time
  (`ToggleGroup`, 44px) → Details (`Field`s, text errors + `aria-invalid`, focus to the first invalid field) →
  Check and send: summary, "Send on WhatsApp" (wa.me link, new tab, toast), "Call instead", "Copy message".
- A preselected service skips to Date. Focus returns to the opening button on close (`finalFocus`).
- Copy in `bookingCopy`. Nothing is stored or sent anywhere except the visitor's own WhatsApp.

**Motion**
- Step change: slide/fade 0.25s `power3.inOut` (direction-aware). Progress bar `scaleX`. Reduced motion: instant.

**Done when**
- [x] Every service → correct message (unit-tested + checked in browser); closed days and past slots disabled
- [x] Keyboard: Escape closes, focus returns; step heading gets focus; live "Step n of 5" for screen readers
- [ ] Clipboard + the real WhatsApp hand-off: check on a phone (the in-app browser blocks both)

## Phase 12: SEO and polish ☑

**Built**
- `lib/site.ts`: `siteUrl` (`NEXT_PUBLIC_SITE_URL`, else Vercel's production URL, else localhost) and `brandHex`
  (palette hex for generated images and `themeColor`, the only places CSS tokens can't reach).
- Root `metadata`: `metadataBase`, title template (`%s · Alpha King`), local-search description and keywords,
  canonical, Open Graph (`en_KE`) + Twitter `summary_large_image`, `formatDetection.telephone: false`. Copy in `seo`.
- `app/opengraph-image.tsx`: 1200×630, Obsidian, brass dot + emphasis word, headline from `hero`. Headline in
  Instrument Serif from `assets/fonts/InstrumentSerif-Regular.ttf` (OFL 1.1, licence in `assets/fonts/OFL.txt`;
  Satori can't read next/font's woff2). Small text in the Geist that next/og ships, so serif stays headline-only.
- JSON-LD `HairSalon` in the home page (`lib/structured-data.ts` + 4 tests): address, phone, hours grouped by equal
  times, KSh price range, payment, map, socials. Escaped against `</script>`.
- `app/sitemap.ts`, `app/robots.ts` (disallow /design-system, which is also noindex).
- `app/not-found.tsx`: "This chair's empty." (noindex, one h1, Home + WhatsApp). Real 404 status.
- `app/icon.tsx` + `app/apple-icon.tsx`: brass initial on Obsidian, **placeholder until the client has a logo**.
  Removed the create-next-app `favicon.ico`.

**Done when**
- [x] All routes prerender (`pnpm build`); OG image renders; robots/sitemap/JSON-LD correct; 404 branded
- [ ] Set `NEXT_PUBLIC_SITE_URL` when the domain is known (sitemap, canonical and OG URLs use it)
- [ ] Validate JSON-LD in Google's Rich Results Test after deploy (needs a public URL)

## Phase 13: QA and launch (in progress: code QA done, launch steps in `LAUNCH.md`)

- Lighthouse mobile on Vercel preview: meet REQUIREMENTS §8.1 budgets; fix regressions.
- Test matrix: Chrome Android (real device if possible), iOS Safari, desktop Chrome/Safari/Firefox; widths 360–1440.
- Reduced motion, JS-off, keyboard-only, screen reader (TalkBack/VoiceOver) passes.
- Replace all placeholders with client content; final copy review in brand voice.
- Deploy to Vercel, connect domain, submit sitemap in Google Search Console, update Google Business Profile link.

**QA done here (production build, `next start`)**
- Widths 360 / 375 / 414 / 768 / 1280 / 1440, dark + light: no horizontal scroll, no console errors, no content
  left hidden after scrolling.
- LCP = the h1 at ~180ms, CLS 0 (unthrottled desktop pane; real numbers need Lighthouse on the preview).
- JS-off: every section's content is in the server HTML; nothing is hidden without the `motion` class.
- DOM audit: 1 h1, no heading-level skips, all 37 images have alt, no unnamed controls, landmarks present.

**Fixed**
- JS on `/`: **308KB → 282KB gzip**. Mobile menu (Base UI dialog/focus trap/scroll lock) moved to
  `components/site/mobile-menu.tsx`, loaded on first touch of the menu button. Gallery carousel rewritten with
  native CSS scroll-snap (embla removed from the page; it also swipes without JS).
- Duplicate ids: SplitText clones an inline `<span id>` when a heading wraps, so `aria-labelledby` was ambiguous.
  `SplitReveal` now takes `id` and puts it on the heading (all 7 sections updated).
- Header at 768–1023px overflowed the pill by 4px: full nav now from `lg`; tablets get the menu button + Book.
- Header logo link 24px tall → 44px tap target.

**Open**
- [x] JS budget: 282KB vs 260KB. Framework (Next 16 + React) is ~175KB, GSAP + plugins ~46KB; the rest is the
      sections. Idris chose to keep every feature and raise the budget to **290KB** (REQUIREMENTS §8.1). New code
      that adds to the first load must fit under it; load anything optional on demand (like the menu and booking).
- [ ] Everything in `LAUNCH.md` (client content, deploy, real-device and screen-reader QA).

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
