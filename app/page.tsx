import { BookButton } from "@/components/booking/book-button"
import { SiteFooter } from "@/components/site/footer"
import { SiteHeader } from "@/components/site/header"
import { MobileBookBar } from "@/components/site/mobile-book-bar"
import { OpenStatus } from "@/components/site/open-status"
import { Photo } from "@/components/site/photo"
import { Button } from "@/components/ui/button"
import { photos, shop } from "@/lib/content"

// Section shells so the nav, anchors and book bar can be tested. Each is replaced in its own phase.
const upcoming = [
  { id: "services", title: "Services and prices", phase: "Phase 6" },
  { id: "story", title: "Our story", phase: "Phase 7" },
  { id: "gallery", title: "Gallery", phase: "Phase 8" },
  { id: "visit", title: "Visit us", phase: "Phase 10" },
]

export default function Page() {
  return (
    <>
      <div id="top" />
      <SiteHeader />

      <main id="main" tabIndex={-1}>
        {/* Placeholder hero. The real hero and its intro timeline are Phase 4. */}
        <section
          id="hero"
          className="dark relative isolate flex min-h-svh flex-col justify-end overflow-hidden bg-background text-foreground"
        >
          <Photo image={photos.hero} fill preload sizes="100vw" className="-z-20 object-cover" />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/70 to-background/10"
          />
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-20 md:px-8">
            <span className="type-caption text-muted-foreground">
              {shop.area} · <OpenStatus />
            </span>
            <h1 className="type-display max-w-4xl">
              The <em>sharpest</em> fade in Nairobi.
            </h1>
            <p className="type-body-lg max-w-prose text-muted-foreground">{shop.tagline}</p>
            <div className="flex flex-wrap gap-3">
              <BookButton size="lg" />
              <Button size="lg" variant="outline" nativeButton={false} render={<a href="#services" />}>
                See prices
              </Button>
            </div>
          </div>
        </section>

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
