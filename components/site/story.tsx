import { ClipReveal, Counter, Parallax, Reveal, SplitReveal } from "@/components/motion"
import { Photo } from "@/components/site/photo"
import { photos, story } from "@/lib/content"

/**
 * S5: tall photo + short story + three stats.
 * Photo: frame opens (ClipReveal), image drifts inside it (Parallax, desktop only). The image layer is 140% tall,
 * offset 20% up, so a ±12% drift (of 140%) never shows an edge.
 */
export function Story() {
  return (
    <section id="story" aria-labelledby="story-title" className="border-t">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2 md:gap-16 md:px-8 md:py-32">
        <ClipReveal className="relative aspect-4/5 rounded-4xl border">
          <div className="absolute inset-0">
            <Parallax speed={0.12} className="absolute inset-x-0 -top-1/5 h-7/5">
              <Photo
                image={photos.storyInterior}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </Parallax>
          </div>
        </ClipReveal>

        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <p className="type-eyebrow text-muted-foreground">{story.eyebrow}</p>
            <SplitReveal as="h2" className="type-headline">
              <span id="story-title">{story.heading}</span>
            </SplitReveal>
          </div>

          <Reveal stagger className="flex flex-col gap-4">
            {story.body.map((p) => (
              <p key={p} className="type-body-lg text-muted-foreground">
                {p}
              </p>
            ))}
          </Reveal>

          <dl className="grid grid-cols-3 gap-4 border-t pt-8">
            {story.stats.map((s) => (
              <div key={s.label} className="flex flex-col gap-1">
                <dt className="type-caption order-2 text-muted-foreground">{s.label}</dt>
                <dd className="order-1">
                  <Counter to={s.value} suffix={s.suffix} decimals={s.decimals} className="type-headline" />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}
