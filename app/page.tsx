import { Categories } from "@/components/site/categories"
import { SiteFooter } from "@/components/site/footer"
import { SiteHeader } from "@/components/site/header"
import { Hero } from "@/components/site/hero"
import { MobileBookBar } from "@/components/site/mobile-book-bar"
import { Services } from "@/components/site/services"
import { ServicesMarquee } from "@/components/site/services-marquee"
import { Statement } from "@/components/site/statement"
import { Story } from "@/components/site/story"

// Section shells so the nav, anchors and book bar can be tested. Each is replaced in its own phase.
const upcoming = [
  { id: "gallery", title: "Gallery", phase: "Phase 8" },
  { id: "visit", title: "Visit us", phase: "Phase 10" },
]

export default function Page() {
  return (
    <>
      <div id="top" />
      <SiteHeader />

      <main id="main" tabIndex={-1}>
        <Hero />
        <Categories />
        <ServicesMarquee />
        <Services />
        <Story />
        <Statement />

        {upcoming.map((s) => (
          <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="border-t">
            <div className="mx-auto flex min-h-[70svh] max-w-6xl flex-col gap-3 px-5 py-20 md:px-8 md:py-32">
              <span className="type-eyebrow text-muted-foreground">{s.phase}</span>
              <h2 id={`${s.id}-title`} className="type-headline">
                {s.title}
              </h2>
              <p className="type-body text-muted-foreground">Section shell. Built in {s.phase}.</p>
            </div>
          </section>
        ))}
      </main>

      <SiteFooter />
      <MobileBookBar />
    </>
  )
}
