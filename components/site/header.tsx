"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { MenuIcon } from "lucide-react"

import { BookButton } from "@/components/booking/book-button"
import { useLenis } from "@/components/motion"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { nav, shop } from "@/lib/content"
import { gsap, ScrollTrigger } from "@/lib/gsap"
import { duration, ease } from "@/lib/motion"
import { scrollToHash } from "@/lib/scroll"
import { useMotion } from "@/lib/use-motion"

const loadMobileMenu = () => import("@/components/site/mobile-menu")
const MobileMenu = dynamic(() => loadMobileMenu().then((m) => m.MobileMenu), { ssr: false })

/** Floating pill header. Hides on scroll down, returns on scroll up, at the top, or when anything in it gets focus. */
export function SiteHeader() {
  const ref = React.useRef<HTMLElement>(null)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [menuLoaded, setMenuLoaded] = React.useState(false)
  const menuButtonRef = React.useRef<HTMLButtonElement>(null)
  // One brass button per viewport (DESIGN.md §1.2): outline while the hero (with its own Book button) is on screen.
  const [heroInView, setHeroInView] = React.useState(true)
  const pendingHash = React.useRef<string | null>(null)

  React.useEffect(() => {
    const hero = document.getElementById("hero")
    if (!hero) {
      const id = requestAnimationFrame(() => setHeroInView(false))
      return () => cancelAnimationFrame(id)
    }
    // "In view" = the hero still reaches below the top 35% of the screen.
    const io = new IntersectionObserver(([entry]) => setHeroInView(entry.isIntersecting), {
      rootMargin: "-35% 0px 0px 0px",
    })
    io.observe(hero)
    return () => io.disconnect()
  }, [])
  const lenis = useLenis()

  useMotion(ref, ({ reduce }) => {
    const el = ref.current
    if (!el) return

    const to = (yPercent: number) =>
      gsap.to(el, { yPercent, duration: reduce ? 0 : duration.base, ease: ease.inOut, overwrite: true })

    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate(self) {
        if (self.scroll() < 120 || self.direction === -1) to(0)
        else to(-160)
      },
    })
    // Keyboard users must never tab into an off-screen header.
    const onFocus = () => to(0)
    el.addEventListener("focusin", onFocus)

    return () => {
      st.kill()
      el.removeEventListener("focusin", onFocus)
    }
  })

  // Mobile menu: close first, then scroll once the sheet has released the scroll lock.
  const onMenuLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const hash = e.currentTarget.getAttribute("href")
    if (!hash?.startsWith("#")) return
    e.preventDefault()
    pendingHash.current = hash
    setMenuOpen(false)
  }

  return (
    <header ref={ref} className="fixed inset-x-0 top-3 z-40 px-3 md:top-4 md:px-8">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 rounded-full border bg-background/85 px-2 backdrop-blur-md">
        <a href="#top" className="flex min-h-11 items-center gap-3 text-base font-semibold tracking-tight whitespace-nowrap">
          <Image src="/logo.png" alt="" width={48} height={48} className="size-12 rounded-full" />
          {shop.name}
        </a>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {nav.map((link) => (
              <li key={link.href}>
                <Button variant="ghost" nativeButton={false} render={<a href={link.href} />}>
                  {link.label}
                </Button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <BookButton
            icon={false}
            variant={heroInView ? "outline" : "default"}
            className="hidden md:inline-flex"
          />

          <Button
            ref={menuButtonRef}
            variant="ghost"
            size="icon"
            // Tablets (768–1023) get the menu too: the full nav + Book don't fit the pill there.
            className="lg:hidden"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            // Start downloading the menu as soon as a finger or pointer lands on the button.
            onPointerDown={loadMobileMenu}
            onFocus={loadMobileMenu}
            onClick={() => {
              setMenuLoaded(true)
              setMenuOpen(true)
            }}
          >
            <MenuIcon />
          </Button>
          {menuLoaded && (
            <MobileMenu
              open={menuOpen}
              onOpenChange={setMenuOpen}
              onClosed={() => {
                if (pendingHash.current) {
                  scrollToHash(pendingHash.current, lenis)
                  pendingHash.current = null
                }
              }}
              onLinkClick={onMenuLinkClick}
              returnFocus={menuButtonRef}
            />
          )}
        </div>
      </div>
    </header>
  )
}
