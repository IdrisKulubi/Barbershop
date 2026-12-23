import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { PhoneIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { privacyCopy as copy, shop } from "@/lib/content"
import { formatPhone } from "@/lib/format"

export const metadata: Metadata = {
  title: copy.title,
  description: copy.intro,
  alternates: { canonical: "/privacy" },
}

export default function PrivacyPage() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-10 px-5 py-10 md:py-16">
      <Link href="/" className="flex min-h-11 items-center gap-3 self-start font-semibold tracking-tight">
        <Image src="/logo.png" alt="" width={40} height={40} className="size-10 rounded-full" />
        {shop.name}
      </Link>
      <div className="flex flex-col gap-3">
        <h1 className="type-headline">{copy.title}</h1>
        <p className="type-body-lg text-muted-foreground">{copy.intro}</p>
      </div>
      {copy.sections.map((s) => (
        <section key={s.title} className="flex flex-col gap-3">
          <h2 className="type-title">{s.title}</h2>
          {s.body.map((text) => (
            <p key={text} className="type-body text-muted-foreground">
              {text}
            </p>
          ))}
        </section>
      ))}
      <div className="flex flex-col items-start gap-4 border-t pt-8">
        <p className="type-body">
          {shop.name}, {shop.address}
        </p>
        <Button variant="outline" nativeButton={false} render={<a href={`tel:${shop.phone}`} />}>
          <PhoneIcon data-icon="inline-start" />
          {formatPhone(shop.phone)}
        </Button>
        <p className="type-caption text-muted-foreground">Last changed {copy.updated}</p>
      </div>
    </main>
  )
}
