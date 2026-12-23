import { BookButton } from "@/components/booking/book-button"
import { Reveal, SplitReveal } from "@/components/motion"
import { Photo } from "@/components/site/photo"
import { barbersIntro } from "@/lib/content"
import type { TeamMember } from "@/lib/data/team"
import { initials } from "@/lib/format"

/**
 * S8: the team. Photo, name, specialty (when known), "Book".
 * The people come from the database (lib/data/team.ts), so the admin can change them.
 * The specialty sits on the photo. On a mouse it appears on hover/focus (and the photo lifts);
 * on touch it is always shown, since there's no hover to find it.
 */
export function Barbers({ team }: { team: TeamMember[] }) {
  if (!team.length) return null

  return (
    <section id="barbers" aria-labelledby="barbers-title" className="border-t">
      <div className="page-container flex flex-col gap-10 py-20 md:gap-14 md:py-32">
        <div className="flex flex-col gap-3">
          <p className="type-eyebrow text-muted-foreground">{barbersIntro.eyebrow}</p>
          <SplitReveal id="barbers-title" as="h2" className="type-headline">
            {barbersIntro.title}
          </SplitReveal>
        </div>

        <Reveal as="ul" stagger className="grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-12 lg:grid-cols-4">
          {team.map((b) => (
            <li key={b.id} className="group flex flex-col gap-5">
              <div className="dark relative aspect-3/4 overflow-hidden rounded-4xl border">
                <div className="absolute inset-0 transition-[scale,translate] duration-600 ease-out pointer-fine:group-hover:-translate-y-2 pointer-fine:group-hover:scale-105 motion-reduce:transition-none">
                  {b.image ? (
                    <Photo
                      image={b.image}
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="object-cover"
                    />
                  ) : (
                    // No photo yet. The name is right below, so this is decoration.
                    <span aria-hidden className="type-headline grid size-full place-items-center bg-muted text-muted-foreground">
                      {initials(b.name)}
                    </span>
                  )}
                </div>
                {b.specialty && (
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-linear-to-t from-background to-transparent p-6 pt-16 transition-[opacity,translate] duration-300 pointer-fine:translate-y-2 pointer-fine:opacity-0 pointer-fine:group-focus-within:translate-y-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:translate-y-0 pointer-fine:group-hover:opacity-100">
                  <span className="type-eyebrow text-muted-foreground">Specialty</span>
                  <span className="type-body text-foreground">{b.specialty}</span>
                </div>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="type-title">{b.name}</h3>
                <BookButton
                  variant="outline"
                  icon={false}
                  label="Book"
                  aria-label={`Book with ${b.name}`}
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
