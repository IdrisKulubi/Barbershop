"use client"

import * as React from "react"
import { ArrowUpRightIcon, MenuIcon, XIcon } from "lucide-react"

import { BookButton } from "@/components/booking/book-button"
import { Reveal, useLenis } from "@/components/motion"
import { OpenStatus } from "@/components/site/open-status"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { nav, shop } from "@/lib/content"
import { gsap, ScrollTrigger } from "@/lib/gsap"
import { duration, ease } from "@/lib/motion"
import { scrollToHash } from "@/lib/scroll"
import { useMotion } from "@/lib/use-motion"

/** Floating pill header. Hides on scroll down, returns on scroll up, at the top, or when anything in it gets focus. */
export function SiteHeader() {
  const ref = React.useRef<HTMLElement>(null)
  const [menuOpen, setMenuOpen] = React.useState(false)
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
  const onMenuLinkClick = (e: React.MouseEvent<HTMLElement>) => {
    const hash = e.currentTarget.getAttribute("href")
    if (!hash?.startsWith("#")) return
    e.preventDefault()
    pendingHash.current = hash
    setMenuOpen(false)
  }

  return (
    <header ref={ref} className="fixed inset-x-0 top-3 z-40 px-3 md:top-4 md:px-8">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 rounded-full border bg-background/85 pr-2 pl-6 backdrop-blur-md">
        <a href="#top" className="text-base font-semibold tracking-tight whitespace-nowrap">
          {shop.name}
        </a>

        <nav aria-label="Main" className="hidden md:block">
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

          <Sheet
            open={menuOpen}
            onOpenChange={setMenuOpen}
            onOpenChangeComplete={(open) => {
              if (!open && pendingHash.current) {
                scrollToHash(pendingHash.current, lenis)
                pendingHash.current = null
              }
            }}
          >
            <SheetTrigger
              render={<Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" />}
            >
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="right" showCloseButton={false} className="data-[side=right]:w-full">
              <SheetHeader className="flex-row items-center justify-between">
                <SheetTitle className="type-eyebrow text-muted-foreground">Menu</SheetTitle>
                <SheetClose render={<Button variant="ghost" size="icon" aria-label="Close menu" />}>
                  <XIcon />
                </SheetClose>
              </SheetHeader>

              <nav aria-label="Mobile" className="px-6">
                <Reveal as="ul" stagger immediate className="flex flex-col">
                  {nav.map((link) => (
                    <li key={link.href} className="border-b">
                      <a
                        href={link.href}
                        onClick={onMenuLinkClick}
                        className="type-headline flex min-h-16 items-center justify-between py-3"
                      >
                        {link.label}
                        <ArrowUpRightIcon aria-hidden="true" className="size-6 text-muted-foreground" />
                      </a>
                    </li>
                  ))}
                </Reveal>
              </nav>

              <SheetFooter className="gap-4">
                <OpenStatus className="type-caption text-muted-foreground" />
                <BookButton size="lg" className="w-full" onClick={() => setMenuOpen(false)} />
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
