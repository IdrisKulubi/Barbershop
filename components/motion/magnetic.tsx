"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { gsap } from "@/lib/gsap"
import { duration, ease } from "@/lib/motion"
import { useMotion } from "@/lib/use-motion"

type MagneticProps = {
  children: React.ReactNode
  /** Max pull in px. Keep it subtle. */
  strength?: number
  className?: string
}

/** The child drifts slightly toward the pointer. Fine pointers only; nothing on touch or reduced motion. */
export function Magnetic({ children, strength = 8, className }: MagneticProps) {
  const ref = React.useRef<HTMLSpanElement>(null)

  useMotion(ref, ({ finePointer }) => {
    const el = ref.current
    if (!el || !finePointer) return

    const xTo = gsap.quickTo(el, "x", { duration: duration.base, ease: ease.soft })
    const yTo = gsap.quickTo(el, "y", { duration: duration.base, ease: ease.soft })

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
      xTo(gsap.utils.clamp(-1, 1, dx) * strength)
      yTo(gsap.utils.clamp(-1, 1, dy) * strength)
    }
    const onLeave = () => {
      xTo(0)
      yTo(0)
    }

    el.addEventListener("pointermove", onMove)
    el.addEventListener("pointerleave", onLeave)
    return () => {
      el.removeEventListener("pointermove", onMove)
      el.removeEventListener("pointerleave", onLeave)
    }
  })

  return (
    <span ref={ref} className={cn("inline-block", className)}>
      {children}
    </span>
  )
}
