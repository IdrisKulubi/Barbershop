"use client"

import * as React from "react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"

import { gsap, ScrollTrigger } from "@/lib/gsap"
import { media } from "@/lib/motion"

const LenisContext = React.createContext<Lenis | null>(null)

/** The active Lenis instance, or null on touch devices / reduced motion (native scroll). */
export function useLenis() {
  return React.useContext(LenisContext)
}

function subscribe(callback: () => void) {
  const mql = window.matchMedia(media.finePointer)
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

/**
 * Smooth inertial scroll on fine-pointer devices, synced to ScrollTrigger through the GSAP ticker.
 * Touch devices and reduced-motion users keep native scroll.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const enabled = React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(media.finePointer).matches,
    () => false
  )
  const [lenis, setLenis] = React.useState<Lenis | null>(null)

  React.useEffect(() => {
    if (!enabled) return

    const instance = new Lenis({ autoRaf: false, anchors: true, lerp: 0.1 })
    const update = (time: number) => instance.raf(time * 1000) // gsap ticker: seconds → Lenis: ms

    instance.on("scroll", ScrollTrigger.update)
    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)
    // Expose the instance to consumers (useLenis) once it exists.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLenis(instance)

    return () => {
      gsap.ticker.remove(update)
      gsap.ticker.lagSmoothing(500, 33)
      instance.destroy()
      setLenis(null)
    }
  }, [enabled])

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>
}
