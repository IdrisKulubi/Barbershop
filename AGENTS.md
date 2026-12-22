<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Barbershop: rules for every agent and every change

This is a premium barbershop website for Nairobi, Kenya. Stack: Next.js (App Router, RSC) · Tailwind v4 · shadcn/ui (style `base-luma`, **Base UI** primitives, so use `render`, not `asChild`) · `lucide-react` icons · next-themes.

## Before you build ANY component or page

0. Check `PLAN.md` for the current phase and its "Done when" list; `REQUIREMENTS.md` for what the section must contain.
1. **Read `DESIGN.md` in full.** It is the source of truth for color, type, shape, components, imagery, accessibility and voice. If code disagrees with it, the code is wrong.
2. Check `components/ui/` for an existing shadcn component. Compose from it. Need one that isn't installed? `pnpm dlx shadcn@latest add <name>` (then read the file it added).
3. Check the shadcn skill rules (`pnpm dlx shadcn@latest docs <component>`) before using a component's API.

## Hard rules (a change that breaks one is not done)

**Color**
- Only semantic tokens: `bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `bg-primary`, `text-primary-foreground`, `text-brand`, `bg-forest`/`text-forest-foreground`, `bg-mpesa`/`text-mpesa-foreground`, `border`, `ring`, `text-destructive`, `text-success`.
- **Never** raw colors in components: no hex, no `rgb()`, no Tailwind palette colors (`bg-black`, `text-white`, `text-gray-*`, `bg-amber-*`, `bg-green-*`, …).
- **Never** `dark:` color overrides. Tokens flip automatically.
- Brass (`primary` / `brand`) is ≤5% of any screen: **one** default `<Button>` per viewport, price highlights, active state, focus. Not headings, not section backgrounds, not borders everywhere.
- `bg-mpesa` only on the "Pay with M-Pesa" action. `bg-forest` only as a full section band, and that element must also have the `dark` class (fixed-tone surface).
- New color or text/background pair? Compute WCAG contrast first (body ≥ 4.5:1, aim 7:1), then add it to `DESIGN.md` §1.3 and `app/globals.css` (`:root`, `.dark`, `@theme inline`). Don't add colors anywhere else.

**Type**
- Headings use `type-display` (once per page), `type-headline`, `type-title`. Labels use `type-eyebrow`. Prices use `type-price`.
- Serif (`font-display`) only at ≥32px headlines. Everything else Inter. No `font-bold`/`font-black` (max 600).
- Body text ≥ 16px.

**Shape & layout**
- Radius scale from DESIGN.md §3: buttons/badges pill, cards & large containers `rounded-4xl`, inputs `rounded-3xl`, menus `rounded-2xl`. No arbitrary radii (`rounded-[…]`).
- `flex`/`grid` + `gap-*`. No `space-x-*`/`space-y-*`. `size-*` for squares.
- Container: `page-container` (almost full width, up to 1920px, shared side gutter). Sections `py-20 md:py-32`.
- Hairline borders on in-flow cards; shadows only on floating layers.
- `className` on shadcn components is for layout/spacing. Don't restyle their colors. Change a variant in `components/ui/*` only if DESIGN.md requires it, and note it in DESIGN.md.

**Accessibility**
- Tap targets ≥ 44px (Button/Input defaults already are; don't shrink with `h-8` etc.).
- Visible focus is global. Never remove outlines without a replacement.
- Every field has a visible `FieldLabel`; errors as text + `aria-invalid`.
- Dialog/Sheet/Drawer always have a Title. Images have real `alt`.
- Color never carries meaning alone. Respect `prefers-reduced-motion`.
- One `h1` per page; use `header`/`main`/`nav`/`footer`.

**Motion (GSAP), see DESIGN.md §11**
- Use the primitives in `components/motion/` (import from `@/components/motion`) and tokens in `lib/motion.ts`. New animations go through `useMotion()` from `lib/use-motion.ts`. Bespoke timelines only for the hero, statement and footer.
- GSAP only inside `useGSAP({ scope })` in client components, plugins from `lib/gsap.ts`, never at module level or during SSR.
- Every animation has a `gsap.matchMedia()` reduced-motion branch that shows content instantly. No pin/parallax under 768px.
- Animate transform / opacity / clip-path only. Never commit ScrollTrigger `markers`.

**Content**
- Text, prices, hours and images come from `lib/content.ts`. Never hardcode them in components.
- Photos render through `<Photo image={…}>` (`components/site/photo.tsx`), always with `sizes`. Prices via `formatKsh`, times via `formatTime`, open status via `<OpenStatus>`.
- `pnpm test` must pass (Vitest, `lib/**/*.test.ts`). Add tests when you change logic in `lib/`.

**Performance (Kenyan mobile data)**
- `next/image` with `sizes`; keep the hero under ~200KB. Prefer Server Components; add `"use client"` only where needed.

## Definition of done for a component

- [ ] Uses only tokens from DESIGN.md. `grep -nE "#[0-9a-fA-F]{3,6}|bg-(black|white|gray|zinc|neutral|slate|stone|amber|yellow|green|red)-|text-(black|white|gray|zinc|neutral)|dark:" <file>` returns nothing (applies to your files, not the vendored `components/ui/*`).
- [ ] Looks right in dark (default) **and** light.
- [ ] Works at 375px wide with no horizontal scroll.
- [ ] Keyboard reachable with a visible focus ring.
- [ ] `pnpm typecheck`, `pnpm lint` and `pnpm test` pass.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
