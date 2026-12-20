"use client"

import type { RefObject } from "react"

import { gsap, useGSAP } from "@/lib/gsap"
import { media } from "@/lib/motion"

export type MotionConditions = {
  desktop: boolean
  mobile: boolean
  reduce: boolean
  finePointer: boolean
}

type Setup = (conditions: MotionConditions) => void | (() => void)

/**
 * The one way to write an animation in this project.
 * Wraps useGSAP (scoped, auto-cleaned, client-only) + gsap.matchMedia (desktop / mobile / reduced motion).
 * The setup re-runs whenever a condition changes (resize across 768px, reduced-motion toggle).
 */
export function useMotion(
  scope: RefObject<HTMLElement | null>,
  setup: Setup,
  dependencies: unknown[] = []
) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      let initialised = false
      mm.add(media, (context) => {
        const c = context.conditions as MotionConditions
        // First match: run now, so hidden/initial states are set before the first paint.
        if (!initialised) return setup(c)
        // Breakpoint/reduced-motion change: every component reverts and rebuilds in the same tick. Creating
        // ScrollTriggers mid-cascade (especially below a pinned section) can crash ScrollTrigger's refresh
        // ("reading 'end'"), so rebuild one frame later. context.add keeps the new animations and the returned
        // cleanup owned by this context, so reverting still works.
        const run = context.add("rebuild", () => setup(c))
        const id = requestAnimationFrame(() => run())
        return () => cancelAnimationFrame(id)
      })
      initialised = true
      return () => mm.revert()
    },
    { scope, dependencies, revertOnUpdate: true }
  )
}
