"use client"

import * as React from "react"

import { gsap, SplitText } from "@/lib/gsap"
import { useMotion } from "@/lib/use-motion"

type ScrubWordsProps = {
  children: React.ReactNode
  as?: "p" | "h2" | "blockquote" | "div"
  className?: string
  /** Pin the enclosing <section> while the words fill in (desktop only). Give that section `min-h-svh`. */
  pin?: boolean
}

/** Statement text whose words light up as you scroll. Plain text only (no links). */
export function ScrubWords({ children, as: Tag = "p", className, pin = false }: ScrubWordsProps) {
  const ref = React.useRef<HTMLElement>(null)

  useMotion(ref, ({ reduce, desktop }) => {
    const el = ref.current
    if (!el || reduce) return
    // Pin the whole section (give it min-h-svh), not just the text, so the next section can't slide under it.
    const section = el.closest("section") ?? el

    const split = SplitText.create(el, {
      type: "words",
      autoSplit: true,
      onSplit(self) {
        return gsap.fromTo(
          self.words,
          { opacity: 0.15 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.1,
            scrollTrigger:
              pin && desktop
                ? { trigger: section, start: "top top", end: "+=60%", scrub: true, pin: section }
                : { trigger: el, start: "top 80%", end: "bottom 50%", scrub: true },
          }
        )
      },
    })

    return () => split.revert()
  })

  return (
    <Tag ref={ref as React.Ref<never>} className={className}>
      {children}
    </Tag>
  )
}
