"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { gsap, ScrollTrigger } from "@/lib/gsap"
import { useMotion } from "@/lib/use-motion"

type MarqueeProps = {
  children: React.ReactNode
  className?: string
  /** Seconds for one full loop at rest. */
  duration?: number
  /** Speed up with scroll velocity. */
  reactToScroll?: boolean
  /** Accessible name for the strip. */
  label: string
}

/**
 * Infinite horizontal loop. Pauses offscreen, on hover and on keyboard focus.
 * Reduced motion: a static row.
 */
export function Marquee({
  children,
  className,
  duration = 30,
  reactToScroll = true,
  label,
}: MarqueeProps) {
  const ref = React.useRef<HTMLDivElement>(null)
  const tweenRef = React.useRef<ReturnType<typeof gsap.to> | null>(null)

  useMotion(ref, ({ reduce }) => {
    const track = ref.current?.querySelector<HTMLElement>("[data-marquee-track]")
    if (!ref.current || !track || reduce) return

    const tween = gsap.to(track, { xPercent: -50, duration, ease: "none", repeat: -1 })
    tweenRef.current = tween

    const st = ScrollTrigger.create({
      trigger: ref.current,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => (self.isActive ? tween.play() : tween.pause()),
      onUpdate: (self) => {
        if (!reactToScroll || tween.paused()) return
        const boost = gsap.utils.clamp(1, 4, 1 + Math.abs(self.getVelocity()) / 600)
        gsap.to(tween, { timeScale: boost, duration: 0.2, overwrite: true })
        gsap.to(tween, { timeScale: 1, duration: 0.8, delay: 0.2, ease: "power2.out" })
      },
    })

    return () => {
      st.kill()
      tweenRef.current = null
    }
  })

  const pause = () => tweenRef.current?.pause()
  const play = () => tweenRef.current?.play()

  return (
    <div
      ref={ref}
      role="region"
      aria-label={label}
      className={cn("overflow-hidden", className)}
      onMouseEnter={pause}
      onMouseLeave={play}
      onFocusCapture={pause}
      onBlurCapture={play}
    >
      <div data-marquee-track="" className="flex w-max">
        <div className="flex shrink-0 items-center gap-12 pr-12">{children}</div>
        <div className="flex shrink-0 items-center gap-12 pr-12" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  )
}
