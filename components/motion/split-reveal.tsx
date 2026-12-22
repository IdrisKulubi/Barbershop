"use client"

import * as React from "react"

import { gsap, SplitText } from "@/lib/gsap"
import { duration, ease, stagger, trigger } from "@/lib/motion"
import { useMotion } from "@/lib/use-motion"

type SplitRevealProps = {
  children: React.ReactNode
  as?: "h1" | "h2" | "h3" | "p" | "span" | "div"
  /** Put ids here, never on an inner element: SplitText clones inline elements that wrap across lines. */
  id?: string
  className?: string
  /** Reveal by masked lines (default) or masked words. */
  by?: "lines" | "words" | "chars"
  delay?: number
  /** Play on mount (hero) instead of on scroll. */
  immediate?: boolean
}

/**
 * Masked text reveal. Text stays real, selectable and readable by screen readers.
 * Never use on text that contains links.
 */
export function SplitReveal({
  children,
  as: Tag = "div",
  id,
  className,
  by = "lines",
  delay = 0,
  immediate = false,
}: SplitRevealProps) {
  const ref = React.useRef<HTMLElement>(null)

  useMotion(ref, ({ reduce }) => {
    const el = ref.current
    if (!el) return
    gsap.set(el, { autoAlpha: 1 })
    if (reduce) return

    const split = SplitText.create(el, {
      type: by === "lines" ? "lines" : by === "words" ? "words,lines" : "chars,words,lines",
      mask: by,
      autoSplit: true,
      onSplit(self) {
        // Single letters can overhang their own box (the ear of a serif "g"), so the mask needs room on the right.
        if (by === "chars") gsap.set(self.masks, { paddingRight: "0.08em", marginRight: "-0.08em" })
        const targets = by === "lines" ? self.lines : by === "words" ? self.words : self.chars
        return gsap.from(targets, {
          yPercent: 110,
          duration: by === "chars" ? duration.base : duration.slow,
          ease: ease.out,
          stagger: by === "chars" ? stagger.chars : stagger.text,
          delay,
          scrollTrigger: immediate ? undefined : { trigger: el, start: trigger.start, toggleActions: "play complete none none" },
        })
      },
    })

    return () => split.revert()
  })

  return (
    <Tag ref={ref as React.Ref<never>} id={id} data-reveal="" className={className}>
      {children}
    </Tag>
  )
}
