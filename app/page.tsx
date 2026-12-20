import Link from "next/link"
import { CalendarIcon } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"

// Placeholder home — replaced when we build the real site.
export default function Page() {
  return (
    <main className="mx-auto flex min-h-svh max-w-6xl flex-col justify-center gap-8 px-5 py-20 md:px-8">
      <div className="flex items-center justify-between">
        <span className="type-caption text-muted-foreground">
          Westlands · open until 9pm
        </span>
        <ThemeToggle />
      </div>
      <h1 className="type-display max-w-4xl">
        The <em>sharpest</em> fade in Nairobi.
      </h1>
      <p className="type-body-lg max-w-prose text-muted-foreground">
        Cuts, beard sculpting and hot towel shaves, in a room built for you to
        slow down.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button size="lg">
          <CalendarIcon data-icon="inline-start" />
          Book a chair
        </Button>
        <Button
          size="lg"
          variant="outline"
          nativeButton={false}
          render={<Link href="/design-system" />}
        >
          View design system
        </Button>
      </div>
    </main>
  )
}
