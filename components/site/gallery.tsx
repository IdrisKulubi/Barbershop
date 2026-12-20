"use client"

import * as React from "react"
import { ArrowUpRightIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { ClipReveal, SplitReveal } from "@/components/motion"
import { Photo } from "@/components/site/photo"
import { Button } from "@/components/ui/button"
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel"
import { gallery, galleryIntro, shop } from "@/lib/content"
import { gsap } from "@/lib/gsap"
import { useMotion } from "@/lib/use-motion"
import { cn } from "@/lib/utils"

// Varied heights make the three columns read as masonry. Cycles per column so neighbours differ.
const shapes = ["aspect-4/5", "aspect-square", "aspect-3/4"] as const
const COLUMNS = 3
const columns = Array.from({ length: COLUMNS }, (_, c) => gallery.filter((_, i) => i % COLUMNS === c))
// Columns drift at different speeds on desktop: up, still, down.
const drift = [-8, 0, 8]

/**
 * S7. Desktop (md+): three masonry columns, each image clip-reveals, columns drift at different speeds.
 * Mobile: a swipeable carousel with prev / next and a count; no scroll animation.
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
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-20 md:gap-14 md:px-8 md:py-32">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="flex flex-col gap-3">
            <p className="type-eyebrow text-muted-foreground">{galleryIntro.eyebrow}</p>
            <SplitReveal as="h2" className="type-headline">
              <span id="gallery-title">{galleryIntro.title}</span>
            </SplitReveal>
          </div>
          {shop.instagram && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<a href={shop.instagram} target="_blank" rel="noopener noreferrer" />}
              className="self-start md:self-auto"
            >
              {galleryIntro.cta}
              <ArrowUpRightIcon data-icon="inline-end" />
            </Button>
          )}
        </div>

        {/* Desktop: masonry columns */}
        <div className="hidden items-start gap-6 md:flex">
          {columns.map((images, c) => (
            <ul key={c} data-gallery-col="" className={cn("flex flex-1 flex-col gap-6", c === 1 && "mt-16")}>
              {images.map((image, i) => (
                <li key={image.src}>
                  <ClipReveal className={cn("relative rounded-4xl border", shapes[(i + c) % shapes.length])}>
                    <div className="absolute inset-0">
                      <Photo image={image} fill sizes="(min-width: 1152px) 360px, 33vw" className="object-cover" />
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

function MobileGallery() {
  const [api, setApi] = React.useState<CarouselApi>()
  const [selected, setSelected] = React.useState(0)

  React.useEffect(() => {
    if (!api) return
    const onSelect = () => setSelected(api.selectedScrollSnap())
    api.on("select", onSelect)
    return () => {
      api.off("select", onSelect)
    }
  }, [api])

  return (
    <Carousel setApi={setApi} opts={{ align: "start" }} aria-label="Gallery photos" className="md:hidden">
      <CarouselContent className="-ml-3">
        {gallery.map((image, i) => (
          <CarouselItem
            key={image.src}
            aria-label={`${i + 1} of ${gallery.length}`}
            className="basis-5/6 pl-3"
          >
            <div className="relative aspect-4/5 overflow-hidden rounded-4xl border">
              <Photo image={image} fill sizes="85vw" className="object-cover" />
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>

      {/* Prev / count / next. (Nine 44px dots don't fit a 375px screen; this keeps every target full size.) */}
      <div className="mt-4 flex items-center justify-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => api?.scrollPrev()}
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
          onClick={() => api?.scrollNext()}
          disabled={selected === gallery.length - 1}
          aria-label="Next photo"
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </Carousel>
  )
}
