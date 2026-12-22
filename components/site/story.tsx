import { ClipReveal, Counter, Parallax, Reveal, SplitReveal } from "@/components/motion"
import { Photo } from "@/components/site/photo"
import { photos, story } from "@/lib/content"

/**
 * S5: tall photo + short story + three stats.
 * Photo: frame opens (ClipReveal), image drifts inside it (Parallax, desktop only). The image layer is 120% tall,
 * offset 10% up, so a ±8% drift (of 120%) never shows an edge. Taller layers crop portrait photos too hard.
 */
export function Story() {
  return (
    <section id="story" aria-labelledby="story-title" className="border-t">
      <div className="page-container grid items-center gap-12 py-20 md:grid-cols-2 md:gap-16 xl:gap-24 md:py-32">
        <ClipReveal className="relative aspect-4/5 rounded-4xl xl:aspect-square border">
          <div className="absolute inset-0">
            <Parallax speed={0.08} className="absolute inset-x-0 -top-1/10 h-6/5">
              <Photo
                image={photos.storyInterior}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className="object-cover"
              />
            </Parallax>
          </div>
        </ClipReveal>

        <div className="flex max-w-2xl flex-col gap-8">
          <div className="flex flex-col gap-3">
            <p className="type-eyebrow text-muted-foreground">{story.eyebrow}</p>
            <SplitReveal id="story-title" as="h2" className="type-headline">
              {story.heading}
            </SplitReveal>
          </div>

          <Reveal stagger className="flex flex-col gap-4">
            {story.body.map((p) => (
              <p key={p} className="type-body-lg text-muted-foreground">
                {p}
              </p>
            ))}
          </Reveal>

          {story.stats.length > 0 && (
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
          )}
        </div>
      </div>
    </section>
  )
}
