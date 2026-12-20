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
      mm.add(media, (context) => {
        const c = context.conditions as MotionConditions
        return setup(c)
      })
      return () => mm.revert()
    },
    { scope, dependencies, revertOnUpdate: true }
  )
}
