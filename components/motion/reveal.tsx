"use client"

import * as React from "react"

import { gsap } from "@/lib/gsap"
import { distance, duration, ease, stagger as staggerToken, trigger } from "@/lib/motion"
import { useMotion } from "@/lib/use-motion"

type RevealProps = React.ComponentProps<"div"> & {
  as?: "div" | "section" | "ul" | "ol" | "li" | "p" | "span"
  /** Animate each direct child in turn instead of the wrapper as one block. */
  stagger?: boolean
  delay?: number
  immediate?: boolean
}

/** Fade-up reveal on scroll. The default way to bring content in. */
export function Reveal({
  as: Tag = "div",
  stagger = false,
  delay = 0,
  immediate = false,
  children,
  ...props
}: RevealProps) {
  const ref = React.useRef<HTMLElement>(null)

  useMotion(ref, ({ reduce, mobile }) => {
    const el = ref.current
    if (!el) return
    if (reduce) {
      gsap.set(el, { autoAlpha: 1 })
      return
    }

    const targets = stagger ? Array.from(el.children) : [el]
    if (stagger) gsap.set(el, { autoAlpha: 1 })

    // fromTo, not from: `from` reads the resting values off the page, and an element with a CSS transition
    // (e.g. Button's `transition-all`) reports a mid-fade opacity of 0 when the reveal is rebuilt, so it would
    // "reveal" to invisible.
    gsap.fromTo(targets, { autoAlpha: 0, y: mobile ? distance.mobile : distance.desktop }, {
      autoAlpha: 1,
      y: 0,
      duration: duration.slow,
      ease: ease.out,
      stagger: stagger ? staggerToken.items : 0,
      delay,
      scrollTrigger: immediate ? undefined : { trigger: el, start: trigger.start, toggleActions: "play complete none none" },
    })
  })

  return (
    <Tag ref={ref as React.Ref<never>} data-reveal="" {...(props as object)}>
      {children}
    </Tag>
  )
}
