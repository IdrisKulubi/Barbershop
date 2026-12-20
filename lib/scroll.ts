import type Lenis from "lenis"

/** Scroll to an in-page anchor ("#services"). Uses Lenis when active, otherwise native smooth scroll. */
export function scrollToHash(hash: string, lenis: Lenis | null) {
  const el = document.querySelector<HTMLElement>(hash)
  if (!el) return
  if (lenis) {
    lenis.scrollTo(el)
  } else {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" })
  }
  // Move focus for keyboard and screen reader users without a second jump.
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1")
  el.focus({ preventScroll: true })
  history.replaceState(null, "", hash)
}
