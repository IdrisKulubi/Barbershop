"use client"

import { ArrowRightIcon } from "lucide-react"

import { ClipReveal, SplitReveal } from "@/components/motion"
import { Photo } from "@/components/site/photo"
import { categoriesIntro, categoryTiles, fromPrice } from "@/lib/content"
import { formatKsh } from "@/lib/format"
import { setServiceFilter } from "@/lib/service-filter"

/**
 * S2: two big photo tiles. Each is one link: it sets the Services filter, then the anchor scrolls there.
 * Tiles are fixed-tone dark (`dark`) because their text sits on a photo + scrim in both themes.
 */
export function Categories() {
  return (
    <section id="categories" aria-labelledby="categories-title">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-20 md:gap-14 md:px-8 md:py-32">
        <div className="flex flex-col gap-3">
          <p className="type-eyebrow text-muted-foreground">{categoriesIntro.eyebrow}</p>
          <SplitReveal as="h2" className="type-headline max-w-xl">
            <span id="categories-title">{categoriesIntro.title}</span>
          </SplitReveal>
        </div>

        <ul className="grid gap-4 md:grid-cols-2 md:gap-6">
          {categoryTiles.map((tile, i) => (
            <li key={tile.id}>
              <ClipReveal delay={i * 0.12} className="group dark relative aspect-4/5 rounded-4xl border md:aspect-3/4">
                {/* First child: ClipReveal zooms it in. The hover zoom sits one level down (CSS `scale`). */}
                <div className="absolute inset-0">
                  <div className="absolute inset-0 transition-[scale] duration-600 ease-out group-hover:scale-106 group-focus-within:scale-106 motion-reduce:transition-none">
                    <Photo
                      image={tile.image}
                      fill
                      sizes="(min-width: 768px) 50vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-linear-to-t from-background via-background/40 to-transparent"
                />
                <a
                  href="#services"
                  onClick={() => setServiceFilter(tile.id)}
                  aria-label={`${tile.title}: view services, from ${formatKsh(fromPrice(tile.id))}`}
                  className="absolute inset-0 flex flex-col justify-end gap-3 rounded-4xl p-6 text-foreground md:p-10"
                >
                  <span className="type-price text-brand">From {formatKsh(fromPrice(tile.id))}</span>
                  <span className="type-headline">{tile.title}</span>
                  <span className="type-body text-muted-foreground">{tile.blurb}</span>
                  <span className="mt-2 inline-flex min-h-11 items-center gap-2 font-medium">
                    View services
                    <ArrowRightIcon
                      aria-hidden="true"
                      className="size-5 transition-[translate] duration-300 group-hover:translate-x-1 group-focus-within:translate-x-1"
                    />
                  </span>
                </a>
              </ClipReveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
