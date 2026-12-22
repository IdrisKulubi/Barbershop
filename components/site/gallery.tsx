"use client"

import * as React from "react"
import { ArrowUpRightIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { ClipReveal, SplitReveal } from "@/components/motion"
import { Photo } from "@/components/site/photo"
import { InstagramIcon } from "@/components/site/social-icons"
import { Button } from "@/components/ui/button"
import { gallery, galleryIntro, shop } from "@/lib/content"
import { gsap } from "@/lib/gsap"
import { useMotion } from "@/lib/use-motion"
import { cn } from "@/lib/utils"

// Four columns: the one with an extra photo uses squares, the rest tall 2:3 frames, so the columns end level.
const COLUMNS = 4
const columns = Array.from({ length: COLUMNS }, (_, c) => gallery.filter((_, i) => i % COLUMNS === c))
const tallest = Math.max(...columns.map((c) => c.length))
// Neighbouring columns drift in opposite directions on desktop.
const drift = [-4, 4, -4, 4]

/**
 * S7. Desktop (lg+): four columns, each image clip-reveals, columns drift at different speeds.
 * Phones and tablets: a swipeable carousel with prev / next and a count; no scroll animation.
 */
export function Gallery() {
  const ref = React.useRef<HTMLElement>(null)

  useMotion(ref, ({ desktop }) => {
    const section = ref.current
    if (!section || !desktop) return
    gsap.utils.toArray<HTMLElement>("[data-gallery-col]").forEach((col, i) => {
      if (!drift[i]) return
      gsap.fromTo(
        col,
        { yPercent: -drift[i] / 2 },
        {
          yPercent: drift[i] / 2,
          ease: "none",
          scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true },
        }
      )
    })
  })

  return (
    <section ref={ref} id="gallery" aria-labelledby="gallery-title" className="overflow-hidden border-t">
      <div className="page-container flex flex-col gap-10 py-20 md:gap-14 md:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex flex-col gap-3">
            <p className="type-eyebrow text-muted-foreground">{galleryIntro.eyebrow}</p>
            <SplitReveal id="gallery-title" as="h2" className="type-headline">
              {galleryIntro.title}
            </SplitReveal>
          </div>
          {shop.instagram && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={shop.instagram} target="_blank" rel="noopener noreferrer" />}
              className="self-start md:self-auto"
            >
              <InstagramIcon data-icon="inline-start" />
              {galleryIntro.cta}
              <ArrowUpRightIcon data-icon="inline-end" />
            </Button>
          )}
        </div>

        {/* Desktop: masonry columns */}
        <div className="hidden items-start gap-6 lg:flex">
          {columns.map((images, c) => (
            <ul key={c} data-gallery-col="" className="flex flex-1 flex-col gap-6">
              {images.map((image) => (
                <li key={image.src}>
                  <ClipReveal className={cn("relative rounded-4xl border", images.length === tallest ? "aspect-square" : "aspect-2/3")}>
                    <div className="absolute inset-0">
                      <Photo image={image} fill sizes="25vw" className="object-cover" />
                    </div>
                  </ClipReveal>
                </li>
              ))}
            </ul>
          ))}
        </div>

        {/* Mobile: carousel */}
        <MobileGallery />
      </div>
    </section>
  )
}

/**
 * Native scroll-snap carousel (no carousel library: ~17KB less JS, and it swipes without JS).
 * Prev / next scroll by one photo; the count follows the scroll position.
 */
function MobileGallery() {
  const listRef = React.useRef<HTMLUListElement>(null)
  const [selected, setSelected] = React.useState(0)

  const step = () => {
    const list = listRef.current
    const first = list?.children[0] as HTMLElement | undefined
    const second = list?.children[1] as HTMLElement | undefined
    return first && second ? second.offsetLeft - first.offsetLeft : (list?.clientWidth ?? 1)
  }

  const onScroll = () => {
    const list = listRef.current
    if (!list) return
    const atEnd = list.scrollLeft >= list.scrollWidth - list.clientWidth - 2
    setSelected(atEnd ? gallery.length - 1 : Math.round(list.scrollLeft / step()))
  }

  const go = (to: number) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    listRef.current?.scrollTo({ left: to * step(), behavior: reduce ? "auto" : "smooth" })
  }

  return (
    <div className="lg:hidden" role="region" aria-roledescription="carousel" aria-label="Gallery photos">
      <ul
        ref={listRef}
        onScroll={onScroll}
        className="-mx-(--page-gutter) flex snap-x snap-mandatory scroll-px-(--page-gutter) gap-3 overflow-x-auto overscroll-x-contain px-(--page-gutter) [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {gallery.map((image, i) => (
          <li
            key={image.src}
            aria-label={`${i + 1} of ${gallery.length}`}
            className="relative aspect-4/5 w-5/6 shrink-0 md:w-2/5 snap-start overflow-hidden rounded-4xl border"
          >
            <Photo image={image} fill sizes="(min-width: 768px) 40vw, 85vw" className="object-cover" />
          </li>
        ))}
      </ul>

      {/* Prev / count / next. (Nine 44px dots don't fit a 375px screen; this keeps every target full size.) */}
      <div className="mt-4 flex items-center justify-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => go(selected - 1)}
          disabled={selected === 0}
          aria-label="Previous photo"
        >
          <ChevronLeftIcon />
        </Button>
        <p className="type-caption min-w-12 text-center text-muted-foreground tabular-nums" aria-live="polite">
          {selected + 1} / {gallery.length}
        </p>
        <Button
          variant="outline"
          size="icon"
          onClick={() => go(selected + 1)}
          disabled={selected === gallery.length - 1}
          aria-label="Next photo"
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  )
}
