// Motion tokens. Mirrors DESIGN.md §11. Change both together.

export const duration = {
  fast: 0.25, // hover, press, toggles, drawer steps
  base: 0.6, // small reveals
  slow: 0.9, // text lines, cards
  hero: 1.2, // hero intro, section clip reveals
} as const

export const ease = {
  out: "expo.out", // reveals
  inOut: "power3.inOut", // clip-paths, nav
  soft: "power2.out", // hovers, counters
} as const

export const stagger = {
  text: 0.08,
  items: 0.06,
  chars: 0.03,
} as const

export const distance = {
  desktop: 32,
  mobile: 24,
} as const

export const trigger = {
  start: "top 85%",
} as const

// Conditions used by every gsap.matchMedia() setup (see lib/use-motion.ts).
export const media = {
  desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
  mobile: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
  reduce: "(prefers-reduced-motion: reduce)",
  finePointer: "(pointer: fine) and (prefers-reduced-motion: no-preference)",
} as const
