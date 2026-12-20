import { BookButton } from "@/components/booking/book-button"
import { Reveal, SplitReveal } from "@/components/motion"
import { Photo } from "@/components/site/photo"
import { barbers, barbersIntro } from "@/lib/content"

/**
 * S8: the barbers. Photo, name, specialty, "Book with …".
 * The specialty sits on the photo. On a mouse it appears on hover/focus (and the photo lifts);
 * on touch it is always shown, since there's no hover to find it.
 */
export function Barbers() {
  return (
    <section id="barbers" aria-labelledby="barbers-title" className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-5 py-20 md:gap-14 md:px-8 md:py-32">
        <div className="flex flex-col gap-3">
          <p className="type-eyebrow text-muted-foreground">{barbersIntro.eyebrow}</p>
          <SplitReveal as="h2" className="type-headline">
            <span id="barbers-title">{barbersIntro.title}</span>
          </SplitReveal>
        </div>

        <Reveal as="ul" stagger className="grid gap-8 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
          {barbers.map((b) => (
            <li key={b.id} className="group flex flex-col gap-5">
              <div className="dark relative aspect-3/4 overflow-hidden rounded-4xl border">
                <div className="absolute inset-0 transition-[scale,translate] duration-600 ease-out pointer-fine:group-hover:-translate-y-2 pointer-fine:group-hover:scale-105 motion-reduce:transition-none">
                  <Photo
                    image={b.image}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                  />
                </div>
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-linear-to-t from-background to-transparent p-6 pt-16 transition-[opacity,translate] duration-300 pointer-fine:translate-y-2 pointer-fine:opacity-0 pointer-fine:group-focus-within:translate-y-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:translate-y-0 pointer-fine:group-hover:opacity-100">
                  <span className="type-eyebrow text-muted-foreground">Specialty</span>
                  <span className="type-body text-foreground">{b.specialty}</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-4">
                <h3 className="type-title">{b.name}</h3>
                <BookButton
                  variant="outline"
                  icon={false}
                  label={`Book with ${b.name.split(" ")[0]}`}
                  barberId={b.id}
                />
              </div>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  )
}
