"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { gsap } from "@/lib/gsap"
import { duration, ease, trigger } from "@/lib/motion"
import { useMotion } from "@/lib/use-motion"

type ClipRevealProps = React.ComponentProps<"div"> & {
  /** Corner radius used inside the clip-path. Match the element's rounded-* class. Default 26px (rounded-4xl). */
  radius?: number
  immediate?: boolean
  delay?: number
}

/**
 * Image / tile reveal: the frame opens from an inset rectangle while the content inside settles from a slight zoom.
 * Put an <Image> (or any content) inside; the first child gets the zoom.
 */
export function ClipReveal({
  radius = 26,
  immediate = false,
  delay = 0,
  className,
  children,
  ...props
}: ClipRevealProps) {
  const ref = React.useRef<HTMLDivElement>(null)

  useMotion(ref, ({ reduce, mobile }) => {
    const el = ref.current
    if (!el) return
    gsap.set(el, { autoAlpha: 1 })
    if (reduce) return

    const inset = mobile ? 6 : 12
    const inner = el.firstElementChild
    const tl = gsap.timeline({
      delay,
      scrollTrigger: immediate ? undefined : { trigger: el, start: trigger.start, once: true },
    })

    tl.fromTo(
      el,
      { clipPath: `inset(${inset}% ${inset}% ${inset}% ${inset}% round ${radius}px)` },
      { clipPath: `inset(0% 0% 0% 0% round ${radius}px)`, duration: duration.hero, ease: ease.inOut }
    )
    if (inner) {
      tl.from(inner, { scale: 1.15, duration: duration.hero * 1.2, ease: ease.out }, 0)
    }
  })

  return (
    <div ref={ref} data-reveal="" className={cn("overflow-hidden", className)} {...props}>
      {children}
    </div>
  )
}
