import Link from "next/link"
import { CalendarIcon } from "lucide-react"

import { OpenStatus } from "@/components/site/open-status"
import { Photo } from "@/components/site/photo"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { photos, shop } from "@/lib/content"

// Placeholder home, now driven by lib/content.ts. The real hero is Phase 4.
export default function Page() {
  return (
    <main className="dark relative isolate flex min-h-svh flex-col justify-end overflow-hidden bg-background text-foreground">
      <Photo image={photos.hero} fill preload sizes="100vw" className="-z-20 object-cover" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/70 to-background/10"
      />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-20 md:px-8">
        <div className="flex items-center justify-between gap-4">
          <span className="type-caption text-muted-foreground">
            {shop.area} · <OpenStatus />
          </span>
          <ThemeToggle />
        </div>
        <h1 className="type-display max-w-4xl">
          The <em>sharpest</em> fade in Nairobi.
        </h1>
        <p className="type-body-lg max-w-prose text-muted-foreground">{shop.tagline}</p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg">
            <CalendarIcon data-icon="inline-start" />
            Book a chair
          </Button>
          <Button size="lg" variant="outline" nativeButton={false} render={<Link href="/design-system" />}>
            View design system
          </Button>
        </div>
      </div>
    </main>
  )
}
