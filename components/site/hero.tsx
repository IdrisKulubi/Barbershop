"use client"

import * as React from "react"

import { BookButton } from "@/components/booking/book-button"
import { Magnetic } from "@/components/motion"
import { OpenStatus } from "@/components/site/open-status"
import { Photo } from "@/components/site/photo"
import { InstagramIcon, TikTokIcon } from "@/components/site/social-icons"
import { Button } from "@/components/ui/button"
import { hero, shop, type ImageRef } from "@/lib/content"
import { gsap } from "@/lib/gsap"
import { ease } from "@/lib/motion"
import { useMotion } from "@/lib/use-motion"
import { cn } from "@/lib/utils"

const socials = [
  { label: "Instagram", href: shop.instagram, Icon: InstagramIcon },
  { label: "TikTok", href: shop.tiktok, Icon: TikTokIcon },
].filter((s) => Boolean(s.href))

function HeroPanel({ image, preload, className }: { image: ImageRef; preload?: boolean; className?: string }) {
  return (
    <div className={cn("relative flex-1", className)}>
      <Photo
        image={image}
        fill
        preload={preload}
        sizes="(min-width: 1024px) 34vw, (min-width: 768px) 50vw, 100vw"
        quality={60}
        className="object-cover"
      />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-16 bg-linear-to-b from-background to-transparent" />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 hidden w-1/5 bg-linear-to-r from-background to-transparent md:block"
      />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 hidden w-1/5 bg-linear-to-l from-background to-transparent md:block"
      />
    </div>
  )
}

/**
 * Signature moment #1 (DESIGN.md §11). Always dark (fixed-tone over a photo).
 * Intro ≤ 1.6s from first paint (CSS): photo settles, headline rises through a mask, sub + actions fade up,
 * rail and scroll cue arrive. Selector strings below are scoped to this section by useMotion.
 */
export function Hero() {
  const ref = React.useRef<HTMLElement>(null)

  // The intro itself is CSS (globals.css, "Hero intro") so it runs on first paint. GSAP adds only scroll + loop.
  useMotion(ref, ({ reduce, desktop }) => {
    const section = ref.current
    if (!section || reduce) return

    // Scroll cue: a line that drops and drains, only while the hero is on screen.
    const cue = gsap
      .timeline({
        repeat: -1,
        repeatDelay: 0.4,
        delay: 1.4,
        scrollTrigger: {
          trigger: section,
          // "top bottom", not "top top": at scroll 0 a "top top" trigger isn't active yet and the loop never starts.
          start: "top bottom",
          end: "bottom top",
          toggleActions: "play pause resume pause",
        },
      })
      .fromTo("[data-hero-cue-line]", { scaleY: 0, transformOrigin: "top" }, { scaleY: 1, duration: 0.8, ease: ease.inOut })
      .to("[data-hero-cue-line]", { scaleY: 0, transformOrigin: "bottom", duration: 0.8, ease: ease.inOut })

    // Desktop only: photo drifts slower than the page, copy dims as it leaves.
    if (desktop) {
      const scroll = { trigger: section, start: "top top", end: "bottom top", scrub: true }
      gsap.to("[data-hero-parallax]", { yPercent: 15, ease: "none", scrollTrigger: { ...scroll } })
      gsap.to("[data-hero-content]", { opacity: 0.2, ease: "none", scrollTrigger: { ...scroll } })
    }

    return () => cue.kill()
  })

  return (
    <section
      ref={ref}
      id="hero"
      aria-labelledby="hero-title"
      className="dark relative isolate flex min-h-svh flex-col justify-end overflow-hidden bg-background text-foreground"
    >
      <div data-hero-parallax="" className="absolute inset-0 -z-20">
        <div data-hero-image="" className="absolute inset-0">
          {/* Portrait photos side by side across the full width (1 on phones, 2 from md, 3 from lg), so none is stretched
              past its real size. They stay clearly separate photos: each fades into the dark at its edges. The row starts
              a little lower than the page so the header doesn't cover faces. */}
          <div className="absolute inset-x-0 top-14 bottom-0 flex">
            <HeroPanel image={hero.photo} preload className="lg:order-2" />
            <HeroPanel image={hero.photoLeft} className="hidden lg:order-1 lg:block" />
            <HeroPanel image={hero.photoRight} className="hidden md:block lg:order-3" />
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/85 via-45% to-transparent"
      />

      <div
        data-hero-content=""
        className="page-container flex flex-col gap-8 pt-32 pb-24 md:pb-32"
      >
        <p data-hero-fade="" style={{ "--i": 0 } as React.CSSProperties} className="type-caption text-muted-foreground">
          {shop.area} · <OpenStatus />
        </p>
        <h1 id="hero-title" data-hero-title="" className="type-display max-w-4xl">
          {hero.headline.before} <em>{hero.headline.emphasis}</em> {hero.headline.after}
        </h1>
        <p data-hero-fade="" style={{ "--i": 1 } as React.CSSProperties} className="type-body-lg max-w-xl text-muted-foreground">
          {hero.sub}
        </p>
        <div data-hero-fade="" style={{ "--i": 2 } as React.CSSProperties} className="flex flex-wrap items-center gap-3">
          <Magnetic>
            <BookButton size="lg" />
          </Magnetic>
          <Button size="lg" variant="outline" nativeButton={false} render={<a href={hero.secondaryCta.href} />}>
            {hero.secondaryCta.label}
          </Button>
        </div>
      </div>

      {/* Socials rail, large screens only. Reads bottom-to-top like a book spine. In vertical writing, flex-row stacks top to bottom. */}
      <nav
        aria-label="Social"
        data-hero-rail=""
       
        className="absolute top-1/2 right-4 hidden -translate-y-1/2 lg:block xl:right-8"
      >
        <ul className="flex rotate-180 items-center gap-2 [writing-mode:vertical-rl]">
          <li className="type-eyebrow py-3 text-muted-foreground" aria-hidden="true">
            Follow
          </li>
          {socials.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="inline-flex size-11 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
              >
                {/* Upright again: the list itself is turned 180° so "Follow" reads bottom to top. */}
                <s.Icon className="size-5 rotate-180" />
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Scroll cue (decorative). */}
      <div
        aria-hidden="true"
        data-hero-cue=""
       
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 md:flex"
      >
        <span className="type-eyebrow text-muted-foreground">Scroll</span>
        <span className="block h-12 w-px overflow-hidden bg-border">
          <span data-hero-cue-line="" className="block size-full bg-foreground" />
        </span>
      </div>
    </section>
  )
}
