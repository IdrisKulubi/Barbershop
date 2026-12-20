"use client"

import * as React from "react"
import { MessageCircleIcon } from "lucide-react"

import { BookButton } from "@/components/booking/book-button"
import { Button } from "@/components/ui/button"
import { shop } from "@/lib/content"
import { gsap, ScrollTrigger } from "@/lib/gsap"
import { duration, ease } from "@/lib/motion"
import { useMotion } from "@/lib/use-motion"

/**
 * Sticky "Book a chair" bar on phones (< md).
 * Shows after the hero leaves the screen; hides while #visit or the footer is in view (they have their own actions).
 * Hidden = autoAlpha 0, so it also leaves the tab order. Starts `invisible` (no flash before hydration; without JS it never shows, other Book links remain).
 */
export function MobileBookBar() {
  const ref = React.useRef<HTMLDivElement>(null)

  useMotion(ref, ({ reduce }) => {
    const el = ref.current
    if (!el) return

    let shown: boolean | null = null
    const apply = (show: boolean) => {
      if (show === shown) return
      shown = show
      gsap.to(el, {
        yPercent: show ? 0 : 120,
        autoAlpha: show ? 1 : 0,
        duration: reduce ? 0 : duration.base,
        ease: ease.inOut,
        overwrite: true,
      })
    }
    gsap.set(el, { yPercent: 120, autoAlpha: 0 })

    // Elements, not "#id" strings: useGSAP scopes selector strings to this component.
    const hero = document.getElementById("hero")
    const visit = document.getElementById("visit")
    if (!hero || !visit) return

    // Measure only (no callbacks): positions stay correct after resize/refresh.
    const heroEnd = ScrollTrigger.create({ trigger: hero, start: "bottom 80%" })
    const visitStart = ScrollTrigger.create({ trigger: visit, start: "top bottom" })
    // Compare against positions on every update, so a jump (anchor link, End key) can't skip a state.
    const watcher = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        const y = self.scroll()
        apply(y >= heroEnd.start && y < visitStart.start)
      },
      onRefresh: (self) => {
        const y = self.scroll()
        apply(y >= heroEnd.start && y < visitStart.start)
      },
    })
    const triggers = [heroEnd, visitStart, watcher]

    return () => triggers.forEach((t) => t.kill())
  })

  return (
    <div
      ref={ref}
      className="invisible fixed inset-x-0 bottom-0 z-40 border-t bg-background/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
    >
      <div className="flex items-center gap-2">
        <BookButton size="lg" className="flex-1" />
        <Button
          variant="outline"
          size="icon-lg"
          nativeButton={false}
          render={<a href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noopener noreferrer" />}
          aria-label="Chat on WhatsApp"
        >
          <MessageCircleIcon />
        </Button>
      </div>
    </div>
  )
}
