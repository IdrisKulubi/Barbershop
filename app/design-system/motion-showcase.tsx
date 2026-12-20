import { CalendarIcon, ScissorsIcon } from "lucide-react"

import {
  ClipReveal,
  Counter,
  Magnetic,
  Marquee,
  Parallax,
  Reveal,
  ScrubWords,
  SplitReveal,
} from "@/components/motion"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const services = ["Skin fades", "Line-ups", "Beard sculpting", "Hot towel shaves", "Kids' cuts"]

function Demo({ name, note, children }: { name: string; note: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3">
        <code className="text-sm text-brand">{`<${name}>`}</code>
        <span className="type-caption text-muted-foreground">{note}</span>
      </div>
      {children}
    </div>
  )
}

export function MotionShowcase() {
  return (
    <section aria-labelledby="motion" className="flex flex-col gap-16">
      <div className="flex flex-col gap-2">
        <h2 id="motion" className="type-title">
          Motion
        </h2>
        <p className="type-body max-w-prose text-muted-foreground">
          The eight primitives from DESIGN.md §11. Scroll slowly. With reduced motion on, everything
          below is static and fully visible.
        </p>
      </div>

      <Demo name="SplitReveal" note="Masked lines · on scroll · 0.9s expo.out">
        <SplitReveal as="p" className="type-headline max-w-3xl">
          Precision is quiet. You notice it the moment you leave the chair.
        </SplitReveal>
        <SplitReveal as="p" by="chars" className="type-display">
          Sharp.
        </SplitReveal>
      </Demo>

      <Demo name="Reveal stagger" note="Fade-up 32px · 0.06s stagger">
        <Reveal stagger className="grid gap-4 md:grid-cols-3">
          {["Skin fade", "Beard sculpt", "Hot towel shave"].map((name) => (
            <Card key={name}>
              <CardHeader>
                <CardTitle className="type-title">{name}</CardTitle>
                <CardDescription>Each card arrives a beat after the last.</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </Reveal>
      </Demo>

      <Demo name="ClipReveal" note="clip-path inset → 0 · inner zoom 1.15 → 1">
        <ClipReveal className="rounded-4xl">
          <div className="flex aspect-video items-end bg-card p-8 md:aspect-21/9">
            <span className="type-headline">The frame opens.</span>
          </div>
        </ClipReveal>
      </Demo>

      <Demo name="Parallax" note="Desktop only · scrubbed yPercent">
        <div className="relative h-80 overflow-hidden rounded-4xl border bg-card">
          <Parallax speed={0.2} className="absolute inset-x-0 -top-[10%] flex h-[120%] items-center justify-center">
            <ScissorsIcon aria-hidden="true" className="size-24 text-brand" />
          </Parallax>
        </div>
      </Demo>

      <Demo name="ScrubWords" note="Word opacity 0.15 → 1, scrubbed to scroll">
        <ScrubWords className="type-headline max-w-4xl">
          A good cut changes how you walk into a room, how you hold a handshake, how you see yourself
          in the glass.
        </ScrubWords>
      </Demo>

      <Demo name="Marquee" note="Infinite loop · speeds up with scroll · pauses on hover/focus">
        <Marquee label="Our services" className="border-y py-6">
          {services.map((s) => (
            <span key={s} className="flex items-center gap-12">
              <span className="type-headline whitespace-nowrap">{s}</span>
              <ScissorsIcon aria-hidden="true" className="size-6 text-brand" />
            </span>
          ))}
        </Marquee>
      </Demo>

      <Demo name="Counter" note="Counts once on enter · final value in HTML">
        <div className="grid grid-cols-3 gap-6">
          {[
            { to: 12, suffix: "", label: "Years on the block" },
            { to: 48000, suffix: "+", label: "Cuts delivered" },
            { to: 4.9, suffix: "★", label: "Google rating", decimals: 1 },
          ].map((s) => (
            <div key={s.label} className="flex flex-col gap-1">
              <Counter to={s.to} suffix={s.suffix} decimals={s.decimals} className="type-headline" />
              <span className="type-caption text-muted-foreground">{s.label}</span>
            </div>
          ))}
        </div>
      </Demo>

      <Demo name="Magnetic" note="Fine pointers only · max 8px">
        <div>
          <Magnetic>
            <Button size="lg">
              <CalendarIcon data-icon="inline-start" />
              Book a chair
            </Button>
          </Magnetic>
        </div>
      </Demo>
    </section>
  )
}
