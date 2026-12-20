import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon, MessageCircleIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { notFoundCopy, shop } from "@/lib/content"

export const metadata: Metadata = {
  title: notFoundCopy.title,
  robots: { index: false },
}

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="flex min-h-svh items-center">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-20 md:px-8">
        <p className="type-eyebrow text-muted-foreground">{notFoundCopy.eyebrow}</p>
        <h1 className="type-display">{notFoundCopy.title}</h1>
        <p className="type-body-lg max-w-xl text-muted-foreground">{notFoundCopy.body}</p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" nativeButton={false} render={<Link href="/" />}>
            <ArrowLeftIcon data-icon="inline-start" />
            {notFoundCopy.home}
          </Button>
          <Button
            size="lg"
            variant="outline"
            nativeButton={false}
            render={<a href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noopener noreferrer" />}
          >
            <MessageCircleIcon data-icon="inline-start" />
            {notFoundCopy.whatsapp}
          </Button>
        </div>
      </div>
    </main>
  )
}
