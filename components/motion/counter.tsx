"use client"

import * as React from "react"

import { gsap } from "@/lib/gsap"
import { duration as durations, ease, trigger } from "@/lib/motion"
import { useMotion } from "@/lib/use-motion"

type CounterProps = {
  to: number
  prefix?: string
  suffix?: string
  decimals?: number
  className?: string
}

function format(value: number, decimals: number) {
  return value.toLocaleString("en-KE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/**
 * Counts up once when it enters view. The final value is in the server HTML (SEO) and in an
 * sr-only copy, so screen readers never hear the ticking numbers.
 */
export function Counter({ to, prefix = "", suffix = "", decimals = 0, className }: CounterProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const final = `${prefix}${format(to, decimals)}${suffix}`

  useMotion(ref, ({ reduce }) => {
    const el = ref.current
    const value = el?.querySelector<HTMLElement>("[data-counter-value]")
    if (!el || !value) return
    gsap.set(el, { autoAlpha: 1 })
    if (reduce) return

    const state = { n: 0 }
    value.textContent = `${prefix}${format(0, decimals)}${suffix}`
    gsap.to(state, {
      n: to,
      duration: durations.hero * 1.5,
      ease: ease.soft,
      scrollTrigger: { trigger: el, start: trigger.start, toggleActions: "play complete none none" },
      onUpdate: () => {
        value.textContent = `${prefix}${format(state.n, decimals)}${suffix}`
      },
    })

    return () => {
      value.textContent = final
    }
  }, [to, prefix, suffix, decimals])

  return (
    <span ref={ref} data-reveal="" className={className}>
      <span data-counter-value="" aria-hidden="true" className="tabular-nums">
        {final}
      </span>
      <span className="sr-only">{final}</span>
    </span>
  )
}
