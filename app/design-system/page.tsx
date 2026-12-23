import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CalendarIcon, ScissorsIcon } from "lucide-react"

import { ThemeToggle } from "@/components/theme-toggle"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"

import { ContentCheck } from "./content-check"
import { MotionShowcase } from "./motion-showcase"

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
}

// Swatches render the live tokens, so they flip with the theme.
const swatches = [
  { name: "Background", token: "bg-background", note: "Obsidian · Paper" },
  { name: "Card", token: "bg-card", note: "Raised surface" },
  { name: "Foreground", token: "bg-foreground", note: "Bone · Ink" },
  { name: "Muted text", token: "bg-muted-foreground", note: "Stone" },
  { name: "Primary", token: "bg-primary", note: "Brass · Bronze" },
  { name: "Forest", token: "bg-forest", note: "Karura band" },
  { name: "M-Pesa", token: "bg-mpesa", note: "Pay button only" },
  { name: "Destructive", token: "bg-destructive", note: "Errors" },
]

const contrast = [
  ["Bone on Obsidian", "16.3:1"],
  ["Stone on Obsidian", "6.9:1"],
  ["Obsidian on Brass", "7.9:1"],
  ["Bone on Karura", "10.5:1"],
  ["Ink on Paper", "15.9:1"],
  ["Bronze on Paper", "5.7:1"],
]

export default function DesignSystemPage() {
  // Internal: not on the live site.
  if (process.env.VERCEL_ENV === "production") notFound()
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex max-w-6xl flex-col gap-20 px-5 py-16 md:px-8 md:py-24">
      <header className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-3">
          <span className="type-eyebrow text-brand">Design system</span>
          <h1 className="type-headline">
            Obsidian, bone and <em>brass</em>.
          </h1>
          <p className="type-body-lg max-w-prose text-muted-foreground">
            Every token below comes from DESIGN.md and flips between dark and
            light. Use the toggle to check both.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <section aria-labelledby="color" className="flex flex-col gap-6">
        <h2 id="color" className="type-title">
          Color
        </h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {swatches.map((s) => (
            <div key={s.name} className="flex flex-col gap-2">
              <div className={`${s.token} aspect-4/3 rounded-3xl border`} />
              <div className="flex flex-col">
                <span className="text-sm font-medium">{s.name}</span>
                <span className="type-caption text-muted-foreground">{s.note}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2 md:grid-cols-3">
          {contrast.map(([pair, ratio]) => (
            <div key={pair} className="flex justify-between border-b py-2">
              <span className="type-caption text-muted-foreground">{pair}</span>
              <span className="type-caption type-price">{ratio}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="type" className="flex flex-col gap-6">
        <h2 id="type" className="type-title">
          Type
        </h2>
        <div className="flex flex-col gap-5">
          <p className="type-display">
            Walk in <em>sharp</em>.
          </p>
          <p className="type-headline">Cuts that hold their line.</p>
          <p className="type-title">Skin fade with hard part</p>
          <p className="type-body-lg max-w-prose text-muted-foreground">
            Lead paragraph in Inter. Warm, short and confident, the way a good
            barber talks.
          </p>
          <p className="type-body max-w-prose">
            Body copy at 16px with a 1.6 line height, readable outdoors on a
            budget phone.
          </p>
          <span className="type-eyebrow text-muted-foreground">Eyebrow label</span>
        </div>
      </section>

      <section aria-labelledby="actions" className="flex flex-col gap-6">
        <h2 id="actions" className="type-title">
          Actions
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            <CalendarIcon data-icon="inline-start" />
            Book a chair
          </Button>
          <Button variant="outline">See prices</Button>
          <Button variant="secondary">Gallery</Button>
          <Button variant="ghost">About</Button>
          <Button variant="link">Directions</Button>
          <Button className="bg-mpesa text-mpesa-foreground hover:bg-mpesa/90">
            Pay with M-Pesa
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Featured</Badge>
          <Badge variant="secondary">Popular</Badge>
          <Badge variant="outline">45 min</Badge>
        </div>
      </section>

      <section aria-labelledby="components" className="flex flex-col gap-6">
        <h2 id="components" className="type-title">
          Components
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="type-title">Signature cut</CardTitle>
              <CardDescription>
                Consultation, cut, hot towel and styling.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-baseline justify-between gap-4">
              <span className="type-caption text-muted-foreground">45 min</span>
              <span className="type-price text-lg text-brand">KSh 1,500</span>
            </CardContent>
            <CardFooter>
              <Button className="w-full">
                <ScissorsIcon data-icon="inline-start" />
                Book this
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="type-title">Your details</CardTitle>
              <CardDescription>We&apos;ll confirm on WhatsApp.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="ds-name">Name</FieldLabel>
                  <Input id="ds-name" placeholder="Brian Otieno" />
                </Field>
                <Field>
                  <FieldLabel htmlFor="ds-phone">Phone</FieldLabel>
                  <Input id="ds-phone" type="tel" placeholder="+254 712 345 678" />
                  <FieldDescription>Used only for your booking.</FieldDescription>
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>
      </section>

      <section
        aria-labelledby="band"
        className="dark flex flex-col gap-4 rounded-4xl bg-forest p-8 text-forest-foreground md:p-12"
      >
        <span className="type-eyebrow text-brand">Members</span>
        <h2 id="band" className="type-headline">
          The chair is always ready.
        </h2>
        <p className="type-body-lg max-w-prose">
          A Karura band for calm, high-value sections like membership.
        </p>
      </section>

      <MotionShowcase />

      <ContentCheck />

      <Separator />
      <p className="type-caption text-muted-foreground">
        Source of truth: DESIGN.md · Tokens: app/globals.css
      </p>
    </main>
  )
}
