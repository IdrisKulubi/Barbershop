"use client"

import * as React from "react"

import { BookButton } from "@/components/booking/book-button"
import { Magnetic } from "@/components/motion"
import { OpenStatus } from "@/components/site/open-status"
import { Photo } from "@/components/site/photo"
import { Button } from "@/components/ui/button"
import { hero, shop } from "@/lib/content"
import { gsap } from "@/lib/gsap"
import { ease } from "@/lib/motion"
import { useMotion } from "@/lib/use-motion"

const socials = [
  { label: "Instagram", href: shop.instagram },
  { label: "TikTok", href: shop.tiktok },
  { label: "WhatsApp", href: `https://wa.me/${shop.whatsapp}` },
].filter((s): s is { label: string; href: string } => Boolean(s.href))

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
          <Photo
            image={hero.photo}
            fill
            preload
            sizes="100vw"
            quality={45}
            maxWidth={1600}
            className="object-cover"
          />
        </div>
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/70 to-background/10"
      />

      <div
        data-hero-content=""
        className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 pt-32 pb-24 md:px-8 md:pb-32"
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
                className="inline-flex min-w-11 items-center justify-center py-3 text-muted-foreground transition-colors hover:text-foreground"
              >
                {s.label}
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
