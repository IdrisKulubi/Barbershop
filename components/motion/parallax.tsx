"use client"

import * as React from "react"

import { gsap } from "@/lib/gsap"
import { useMotion } from "@/lib/use-motion"

type ParallaxProps = React.ComponentProps<"div"> & {
  /** Fraction of the element's height to travel each way. 0.1–0.2 is plenty. Negative moves against scroll. */
  speed?: number
}

/**
 * Scroll-linked vertical drift. Desktop only (no parallax under 768px or with reduced motion).
 * Wrap the parent in `overflow-hidden` and make this element slightly taller than its frame (e.g. h-[120%]) for images.
 */
export function Parallax({ speed = 0.15, children, ...props }: ParallaxProps) {
  const ref = React.useRef<HTMLDivElement>(null)

  useMotion(ref, ({ desktop }) => {
    const el = ref.current
    if (!el || !desktop) return

    gsap.fromTo(
      el,
      { yPercent: -speed * 100 },
      {
        yPercent: speed * 100,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
      }
    )
  })

  return (
    <div ref={ref} {...props}>
      {children}
    </div>
  )
}
