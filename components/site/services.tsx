"use client"

import * as React from "react"
import { CheckIcon, ClockIcon } from "lucide-react"

import { BookButton } from "@/components/booking/book-button"
import { SplitReveal } from "@/components/motion"
import { Photo } from "@/components/site/photo"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Badge } from "@/components/ui/badge"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { serviceCategories, servicesIntro, type Service } from "@/lib/content"
import { formatDuration, formatKsh } from "@/lib/format"
import { gsap, ScrollTrigger } from "@/lib/gsap"
import { distance, duration, ease, media, stagger, trigger } from "@/lib/motion"
import {
  getServiceFilter,
  setServiceFilter,
  subscribeServiceFilter,
  type ServiceFilter,
} from "@/lib/service-filter"
import { useMotion } from "@/lib/use-motion"

const filters: { id: ServiceFilter; label: string }[] = [{ id: "all", label: "All" }, ...serviceCategories]

/**
 * S4: the price list. The filter is shared with the category tiles (lib/service-filter.ts).
 * Changing it: visible cards fade out (0.2s), the list re-renders, the new cards stagger in.
 */
export function Services({ services }: { services: Service[] }) {
  const ref = React.useRef<HTMLElement>(null)
  const listRef = React.useRef<HTMLUListElement>(null)
  const filter = React.useSyncExternalStore(subscribeServiceFilter, getServiceFilter, () => "all" as const)
  const visible = filter === "all" ? services : services.filter((s) => s.category === filter)

  // Runs again on every filter change (revertOnUpdate), which is what staggers the new cards in.
  useMotion(
    ref,
    ({ reduce, mobile }) => {
      if (reduce) {
        gsap.set("[data-service-card]", { autoAlpha: 1 })
        return
      }
      const y = mobile ? distance.mobile : distance.desktop
      gsap.set("[data-service-card]", { y })
      const reveal = (batch: Element[]) =>
        gsap.to(batch, { autoAlpha: 1, y: 0, duration: duration.slow, ease: ease.out, stagger: stagger.items, overwrite: true })

      const triggers = ScrollTrigger.batch("[data-service-card]", {
        start: trigger.start,
        // No `once`: a self-killing trigger breaks ScrollTrigger's refresh after a breakpoint change. Re-entering just
        // tweens to the values the cards already have.
        onEnter: reveal,
        // Already scrolled past (e.g. a deep link): show without waiting.
        onLeave: (batch) => gsap.set(batch, { autoAlpha: 1, y: 0 }),
      })
      return () => triggers.forEach((t) => t.kill())
    },
    [filter]
  )

  const onFilterChange = (value: string[]) => {
    const next = filters.find((f) => f.id === value[0])?.id
    if (!next || next === filter) return // single-select: ignore "un-pressing" the current one
    const cards = listRef.current?.querySelectorAll("[data-service-card]")
    if (!cards?.length || window.matchMedia(media.reduce).matches) {
      setServiceFilter(next)
      return
    }
    gsap.to(cards, { autoAlpha: 0, duration: 0.2, ease: "power1.out", onComplete: () => setServiceFilter(next) })
  }

  return (
    <section ref={ref} id="services" aria-labelledby="services-title" className="border-t">
      <div className="page-container flex flex-col gap-10 py-20 md:gap-14 md:py-32">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="flex flex-col gap-3">
            <p className="type-eyebrow text-muted-foreground">{servicesIntro.eyebrow}</p>
            <SplitReveal id="services-title" as="h2" className="type-headline max-w-xl">
              {servicesIntro.title}
            </SplitReveal>
          </div>

          <ToggleGroup
            aria-label="Filter services"
            variant="outline"
            value={[filter]}
            onValueChange={onFilterChange}
            className="flex-wrap"
          >
            {filters.map((f) => (
              <ToggleGroupItem key={f.id} value={f.id} className="px-4">
                {/* Pressed state is a check mark too, not colour alone. */}
                <CheckIcon data-icon="inline-start" aria-hidden="true" className="hidden group-aria-pressed/toggle:block" />
                {f.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <p className="sr-only" aria-live="polite">
          {visible.length} {visible.length === 1 ? "service" : "services"} shown
        </p>

        <ul ref={listRef} className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((s) => (
            <li key={s.id} data-service-card="" data-reveal="">
              <Card className="h-full pt-0">
                {/* Square: the shop's photos are portrait, and a wide crop cuts heads off. */}
                <AspectRatio ratio={1}>
                  <Photo
                    image={s.image}
                    fill
                    sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                  />
                  {s.popular && (
                    <Badge variant="secondary" className="absolute top-4 left-4">
                      Popular
                    </Badge>
                  )}
                </AspectRatio>
                <CardHeader>
                  <CardTitle>
                    {/* h3 inside: CardTitle's own text-base would otherwise beat type-title. */}
                    <h3 className="type-title">{s.name}</h3>
                  </CardTitle>
                  <CardDescription className="type-body">{s.description}</CardDescription>
                </CardHeader>
                <CardFooter className="mt-auto justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    {s.priceKsh === undefined ? (
                      <span className="type-caption text-muted-foreground">Ask for price</span>
                    ) : (
                      <>
                        <span className="type-price text-lg text-brand">{formatKsh(s.priceKsh)}</span>
                        <span className="type-caption inline-flex items-center gap-1.5 text-muted-foreground">
                          <ClockIcon aria-hidden="true" className="size-4" />
                          {formatDuration(s.durationMin)}
                        </span>
                      </>
                    )}
                  </div>
                  <BookButton variant="outline" icon={false} label="Book" serviceId={s.id} aria-label={`Book ${s.name}`} />
                </CardFooter>
              </Card>
            </li>
          ))}
        </ul>

        {services.some((s) => s.priceKsh === undefined) && (
          <p className="type-caption text-muted-foreground">{servicesIntro.note}</p>
        )}
      </div>
    </section>
  )
}
