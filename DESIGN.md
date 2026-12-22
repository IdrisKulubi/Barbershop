---
name: Barbershop
version: 1.0
theme_default: dark
colors:
  dark: # "Obsidian" — the brand. Default theme.
    background: "#121110"   # Obsidian
    foreground: "#F3EEE6"   # Bone
    card: "#1C1A18"         # Obsidian raised
    primary: "#C8A165"      # Brass
    primary-foreground: "#121110"
    primary-hover: "#D6B47F"
    muted-foreground: "#A39C92" # Stone
    secondary: "#26231F"
    border: "#2E2A26"
    input: "#3A3631"
    destructive: "#E5735C"
    success: "#6FBF8E"
  light: # "Paper" — alternate, opt-in.
    background: "#F6F2EB"   # Paper
    foreground: "#1A1816"   # Ink
    card: "#FFFDF9"
    primary: "#7A5A2B"      # Bronze
    primary-foreground: "#FFFDF9"
    primary-hover: "#684B22"
    muted-foreground: "#6B645B"
    secondary: "#ECE6DC"
    border: "#E4DDD2"
    input: "#D6CEC1"
    destructive: "#B3261E"
    success: "#2E6B4F"
  fixed: # same in both modes
    forest: "#1E3B32"       # Karura green — section bands only
    forest-foreground: "#F3EEE6"
    mpesa: "#39B54A"        # M-Pesa pay button ONLY
    mpesa-foreground: "#121110"
typography:
  sans: Inter (next/font, --font-sans)          # all UI + body
  display: Instrument Serif (next/font, --font-instrument-serif)  # big headlines only
  mono: Geist Mono                              # never on customer-facing pages
rounded: # pinned in globals.css, already applied inside components/ui
  button: 26px (rounded-4xl) = full pill at 44-48px height
  badge: pill (rounded-full)
  card_dialog: 26px (rounded-4xl)
  input_select: 22px (rounded-3xl)
  menu_popover_toast: 18px (rounded-2xl)
control_height: 44px default (h-11), 36px sm, 48px lg
---

# Barbershop design system

> The UI is the frame. The haircut is the painting.

A premium Nairobi grooming lounge, not a corner kinyozi. The site should feel like
walking into a warm, dim, leather-and-brass room: calm, confident, expensive, and
easy to use one-handed on a budget Android phone in full sun.

**Source files**

| What | Where |
| --- | --- |
| Tokens (single source of truth in code) | `app/globals.css` |
| Fonts | `app/layout.tsx` (next/font) |
| Components | `components/ui/*` (shadcn, style `base-luma`, Base UI primitives) |
| Agent rules | `AGENTS.md` (read by Claude via `CLAUDE.md`) |
| What we're building | `REQUIREMENTS.md` |
| Build order | `PLAN.md` |
| Motion tokens (code) | `lib/motion.ts`, primitives in `components/motion/` (Phase 1) |

If this file and `globals.css` ever disagree, **this file wins**. Fix the CSS.

---

## 1. Color

### 1.1 The palette

| Name | Hex | Token | Role |
| --- | --- | --- | --- |
| Obsidian | `#121110` | `bg-background` (dark) | Page canvas. Warm near-black, **never `#000`**. |
| Obsidian raised | `#1C1A18` | `bg-card`, `bg-muted`, `bg-popover` | Cards, sheets, menus. |
| Bone | `#F3EEE6` | `text-foreground` | Headlines and body text. |
| Stone | `#A39C92` | `text-muted-foreground` | Secondary text, meta, captions. |
| Brass | `#C8A165` | `bg-primary`, `text-brand`, `ring` | The single accent (dark mode). |
| Karura | `#1E3B32` | `bg-forest` + `text-forest-foreground` | Quiet section bands (membership, loyalty). |
| Paper | `#F6F2EB` | `bg-background` (light) | Light-mode canvas. |
| Ink | `#1A1816` | `text-foreground` (light) | Light-mode text. |
| Bronze | `#7A5A2B` | `bg-primary`, `text-brand` (light) | The single accent (light mode). |
| M-Pesa green | `#39B54A` | `bg-mpesa` + `text-mpesa-foreground` | The M-Pesa payment button. Nothing else. |

Generated images (`next/og`: share image, icons) and `viewport.themeColor` can't use CSS variables. They take hex from `brandHex` in `lib/site.ts`, which mirrors this table. Nowhere else.

### 1.2 Proportion (the 70 / 20 / 5 / 5 rule)

- **~70%** Obsidian surfaces (background + card)
- **~20%** Bone text and photography
- **~5%** Stone secondary text and hairlines
- **≤5%** Brass. Book buttons, price highlights, active/selected state, focus ring, filled rating stars (always with "n out of 5" text). **That's all.**

If a screen looks "gold", it's wrong. Brass only works because it's rare.

### 1.3 Contrast (verified, WCAG 2.2)

| Pair | Ratio | Grade |
| --- | --- | --- |
| Bone on Obsidian | 16.3:1 | AAA |
| Bone on card | 15.0:1 | AAA |
| Stone on Obsidian | 6.9:1 | AA (AAA large) |
| Stone on card | 6.4:1 | AA |
| Brass on Obsidian (text/icon) | 7.9:1 | AAA |
| Obsidian on Brass (button label) | 7.9:1 | AAA |
| Destructive on Obsidian | 6.2:1 | AA |
| Bone on Karura | 10.5:1 | AAA |
| Brass on Karura | 5.1:1 | AA |
| Obsidian on M-Pesa green | 7.1:1 | AAA |
| Ink on Paper | 15.9:1 | AAA |
| Stone (light) on Paper | 5.2:1 | AA |
| Bronze on Paper | 5.7:1 | AA |
| Card-white on Bronze (button label) | 6.2:1 | AA |
| **Brass on Paper** | **2.2:1** | **FAIL. Forbidden.** |

Floor for any new text pairing: **4.5:1** (body) / **3:1** (≥24px or ≥19px semibold).
Aim for 7:1 on body text. Users read this outdoors in equatorial sun.

### 1.4 Why these colors

- **Warm, not cool.** The content is photos of fades, line-ups and beards on dark skin.
  Cool blue-greys make melanin-rich skin look ashy. Warm blacks and bone make it look rich.
- **Near-black, not black.** Pure `#000` + white causes halation on cheap LCD/OLED panels.
- **No barber-pole red/white/blue.** It reads as a budget shop. We're positioned as a lounge.
- **Karura green** nods to Kenya (forest, flag) without being literal.
- **M-Pesa green** is a trust signal Kenyans already know. Diluting it elsewhere breaks that.

---

## 2. Typography

| Utility | Font | Size | Use |
| --- | --- | --- | --- |
| `type-display` | Instrument Serif 400 | clamp 44→88px | One per page. Hero headline. |
| `type-headline` | Instrument Serif 400 | clamp 32→52px | Section headings (H2). |
| `type-statement` | Instrument Serif 400 | clamp 40→80px | Statement section only (scrubbed words). Not a heading. |
| `type-wordmark` | Instrument Serif 400, one line | clamp 48→192px | Footer shop name only. |
| `type-title` | Inter 600 | 20→24px | Card titles, H3. |
| `type-body-lg` | Inter 400 | 18px / 1.6 | Lead paragraphs. |
| `type-body` | Inter 400 | 16px / 1.6 | Default body. **Never smaller for paragraphs.** |
| `type-caption` | Inter 400 | 14px | Meta, helper text. |
| `type-eyebrow` | Inter 600, uppercase, +0.14em | 12px | Small label above a headline. |
| `type-price` | Inter 600, tabular numbers | inherit | All prices (`KSh 1,500`). |

Rules:
- Serif is **display only** (≥32px). Never serif for body, buttons, labels or forms.
- Inter for everything else. Weights: 400, 500, 600. **No 700+.**
- Italic Instrument Serif is allowed for **one** emphasized word in a headline (e.g. *sharpest*).
- Use `type-*` utilities for headings. Don't invent `text-5xl font-bold` combos.
- Max line length for paragraphs: `max-w-prose` (~65ch).
- Prices: always `KSh 1,500` format (non-breaking space), with `type-price`.

---

## 3. Shape, space, elevation

- Radius scale (pinned in `globals.css`): sm 6 · md 8 · lg 10 · xl 14 · 2xl 18 · 3xl 22 · 4xl 26px.
- **Buttons: pill** (26px on a 44–48px control). **Badges: pill.** **Cards, dialogs:** 26px. **Inputs, selects:** 22px. **Menus, popovers, toasts:** 18px.
- The shadcn components already use the right step. In your own markup: large containers `rounded-4xl`, images inside cards `rounded-3xl`, small chips `rounded-full`.
- No radius values outside the scale. No `rounded-[13px]`.
- Spacing: Tailwind 4px scale. Sections breathe: `py-20 md:py-32`. Cards `p-6`. Gaps via `gap-*` (no `space-y-*`).
- Layout container: `page-container` (almost full width, up to 1920px, shared side gutter).
- **Elevation is quiet.** Cards come with a hairline ring + soft `shadow-md` (luma default, tuned subtle in `globals.css`). Your own in-flow blocks use `border` only. Larger shadows (`lg`, `xl`) only on floating layers (menus, dialogs, sheets, toasts).
- No gradients on UI surfaces. The one allowed exception: scrims on hero photos, from `background` to transparent. The bottom one
  (`via-background/85 via-45%`) keeps text legible; short ones at the top and sides fade each photo into the page.

---

## 4. Components

All UI comes from `components/ui` (shadcn, `base-luma`, Base UI primitives, `lucide-react` icons).

| Need | Use | Notes |
| --- | --- | --- |
| Primary action ("Book a chair") | `<Button>` (default) | Brass. **At most one per viewport.** |
| Secondary action ("See prices") | `<Button variant="outline">` | |
| Tertiary / nav | `<Button variant="ghost">` or `variant="link"` | |
| Pay with M-Pesa | `<Button className="bg-mpesa text-mpesa-foreground hover:bg-mpesa/90">` | The only allowed color override on Button. |
| Service / price card | `Card` + `CardHeader/CardTitle/CardDescription/CardContent/CardFooter` | Price uses `type-price text-brand`. |
| Tag ("Popular", "New") | `Badge` | `variant="secondary"` by default; brass `default` only for one featured item. |
| Booking form | `FieldGroup` + `Field` + `FieldLabel` | Every field has a visible label. |
| Time slots, service type | `ToggleGroup` | Not hand-rolled buttons. |
| Date | `Calendar` | |
| Mobile menu | `Sheet` (side="right") | Needs `SheetTitle`. |
| Booking on mobile | `Drawer` | Needs `DrawerTitle`. |
| Confirmations | `toast` from `sonner` | |
| Gallery | `Carousel` + `AspectRatio` | |
| FAQ | `Accordion` | |
| Loading | `Skeleton` / `Spinner` | |

Control heights (already set in the component source):
**44px default** (`h-11`) for Button, Input, Select, Toggle, Tabs, NavigationMenu trigger.
36px `sm`, 48px `lg`. Icon buttons 44px. Never ship a tap target under 44×44px.

---

## 5. Imagery

- Photography is the hero: real cuts, real clients, real barbers. Warm, low-key lighting.
- Prefer close crops of the work (fade line, beard edge) over wide shop shots.
- Always `next/image` with `sizes` set; AVIF/WebP. Data is expensive in Kenya. Keep hero < 200KB.
- Text never sits directly on a busy photo: use the bottom scrim or a card.
- Every image has meaningful `alt` ("Skin fade with hard part, side view"), decorative = `alt=""`.

---

## 6. Accessibility (non-negotiable)

1. Contrast pairs from §1.3 only. New pair → compute it first, add it to the table.
2. Color never carries meaning alone. Booked/available slots get a label or icon too.
3. Visible focus: 2px `ring` outline with 2px offset (global rule in `globals.css`). Never `outline-none` without a replacement.
4. Tap targets ≥ 44×44px. Spacing between adjacent targets ≥ 8px.
5. Body text ≥ 16px. Respect user zoom (no `maximum-scale`).
6. `prefers-reduced-motion` is honored globally: content shows instantly, no smooth scroll, parallax, scrub or marquee. Motion rules: §11.
7. Semantic HTML: one `h1` per page, landmarks (`header`, `main`, `footer`, `nav`), real `<a>` for navigation.
8. Dialogs/Sheets/Drawers always have a Title (use `sr-only` if hidden).
9. Forms: visible labels, errors in text (not just red), `aria-invalid` + `data-invalid`.

---

## 7. Voice

Confident, warm, brief. Speak like a good barber: no hype, no exclamation marks.

- ✅ "Book a chair" · "Walk in sharp." · "Open until 9pm"
- ❌ "Click here to book now!!!" · "Best barbershop ever"
- Sentence case for buttons and headings. Kenyan English spelling (colour, neighbour) in copy.
- Prices in KSh. Phone numbers as `+254 7XX XXX XXX`. WhatsApp is a first-class contact method.

---

## 8. Do / Don't

| Do | Don't |
| --- | --- |
| `bg-background`, `text-muted-foreground`, `bg-primary` | `bg-black`, `text-gray-400`, `bg-yellow-600`, any raw hex in components |
| One brass button per view | Brass headings, brass borders everywhere, brass backgrounds on sections |
| `text-brand` for a single highlighted word, price or icon | Brass text on light backgrounds (use the token. It becomes bronze automatically) |
| `bg-forest` for a whole calm section band | Forest green as text or buttons |
| `bg-mpesa` on the M-Pesa pay button only | Green "success" buttons, green CTAs |
| Pill buttons, 26px cards | Square buttons, arbitrary radii |
| `type-display` once per page | Multiple serif headlines competing in one viewport |
| Hairline borders on cards | Heavy drop shadows on in-flow cards |
| Warm photography, close crops | Stock photos of white models, cold/blue-graded photos |
| Semantic tokens that flip with theme | `dark:` color overrides in components |

---

## 9. Known gaps / decisions

- **Brass stays the accent** (Idris, 2026-12-22), although Alpha King's logo is red and black. It picks up the gold crown
  in the logo. Red appears only inside the logo and the photos, never as a UI colour.
- **Dark is default** (`defaultTheme="dark"`, system preference ignored). Light ("Paper") is available
  through a visible toggle to be built in the header.
- **Forest bands are fixed-tone.** Always put `dark` on the band's element
  (`<section className="dark bg-forest text-forest-foreground">`) so `text-brand`, buttons and muted text
  inside it use the dark tokens. Without it, light mode would put bronze on green (fails contrast).
- **Input fill** (`bg-input/50`) is low-contrast against the canvas by design (luma style). This is
  acceptable only because every field has a visible label. Never ship a label-less input.
- **M-Pesa**: use the green and the words "Pay with M-Pesa". Do not use Safaricom's logo without permission.
- Fonts are loaded via `next/font/google` (self-hosted at build, no layout shift).

## 10. Changing this system

Add a token only when an existing one can't express it. When you do:
1. Add it to the frontmatter and §1 here.
2. Add it to both `:root` and `.dark` in `globals.css`, plus `@theme inline`.
3. Compute contrast and add the row to §1.3.

---

## 11. Motion (GSAP)

Motion is part of the brand: **slow, confident, precise**, like a barber's hand. Never bouncy, never busy.

**Stack:** `gsap` + `@gsap/react` (`useGSAP`) + `ScrollTrigger` + `SplitText`, `lenis` for smooth scroll. Plugins are registered once in `lib/gsap.ts`.

| Token | Value | Use |
| --- | --- | --- |
| fast | 0.25s, `power2.out` | Hover, press, toggles, drawer steps |
| base | 0.6s, `expo.out` | Small reveals |
| slow | 0.9s, `expo.out` | Text lines, cards |
| hero | 1.2–1.6s, `expo.out` | Hero intro, section clip reveals |
| clip/nav | `power3.inOut` | Clip-paths, header hide/show |
| stagger | 0.08 text · 0.06 items · 0.03 chars | |
| offset | 32px desktop · 24px mobile | Fade-up distance |
| trigger | `start: "top 85%"`, play once | Default reveal |

**The vocabulary** (use the primitives in `components/motion/`; don't hand-roll new ones):
masked line reveal (`SplitReveal`) · fade-up (`Reveal`) · clip-path image reveal (`ClipReveal`) · parallax (`Parallax`) ·
scrubbed words (`ScrubWords`) · marquee (`Marquee`) · count-up (`Counter`) · magnetic CTA (`Magnetic`).

**Signature moments** (the only places with bespoke timelines): hero intro, statement scrub, footer wordmark.
The hero intro is CSS keyframes (`globals.css`, under `.motion`) so it plays on first paint without waiting for JS; GSAP handles its scroll effects only. Use the same approach for anything above the fold.

**Rules**
1. Animate only `transform`, `opacity`/`autoAlpha`, `clip-path`. Never layout properties.
2. At most 2 things moving in a viewport. Intro ≤ 1.6s. Content never waits on animation to be usable.
3. Every animation: inside `useGSAP` with a `scope`, wrapped in `gsap.matchMedia()` with desktop / mobile / reduced-motion branches.
4. Mobile (< 768px): no pinning, no parallax, shorter distances. Lenis only on fine pointers.
5. Hidden initial states only under `html.motion` (added by an inline script when JS runs and reduced motion is off). No JS = everything visible.
6. SplitText: `autoSplit: true`, animate in `onSplit`, never on text that contains links.
7. Loops (marquee, reviews) pause offscreen, on hover and on focus, and stop for reduced motion.
8. Brass never animates on its own (no pulsing gold). Motion draws the eye to content, not to colour.
9. "Play once" means `toggleActions: "play complete none none"`, never `once: true`: a trigger that kills itself during a refresh crashes ScrollTrigger after a breakpoint change, and `complete` on leave makes sure content jumped past (anchor link, fast fling) is never left hidden. Never create a ScrollTrigger on an element that isn't rendered (`display: none`, e.g. inside `hidden md:flex`). It breaks ScrollTrigger's refresh for the whole page. Check `el.getClientRects().length` and skip; `useMotion` re-runs at the 768px breakpoint, which is when those layouts appear.
10. Reveals use `fromTo` with explicit end values, not `from`. `from` reads resting values off the page, and anything with a CSS transition (every shadcn Button) can report a mid-fade value, so it reveals to invisible.

