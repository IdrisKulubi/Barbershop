"use client"

import * as React from "react"
import { CheckIcon, CopyIcon, MapPinIcon, MessageCircleIcon, NavigationIcon, PhoneIcon } from "lucide-react"

import { ClipReveal, Reveal, SplitReveal } from "@/components/motion"
import { OpenStatus, useOpenStatus } from "@/components/site/open-status"
import { Photo } from "@/components/site/photo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { shop, visitIntro } from "@/lib/content"
import { formatPhone, formatTime } from "@/lib/format"
import { gsap } from "@/lib/gsap"
import { DAYS, DAY_LABEL } from "@/lib/hours"
import { useMotion } from "@/lib/use-motion"
import { cn } from "@/lib/utils"

/**
 * S11: where, when, how to reach us. Address + directions, live status, hours (today highlighted),
 * WhatsApp / call, M-Pesa till with copy. No embedded map iframe (data cost); "Get directions" opens Google Maps.
 */
export function Visit() {
  return (
    <section id="visit" aria-labelledby="visit-title" className="border-t">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-2 md:gap-16 md:px-8 md:py-32">
        <div className="flex flex-col gap-8">
          <div className="flex flex-col gap-3">
            <p className="type-eyebrow text-muted-foreground">{visitIntro.eyebrow}</p>
            <SplitReveal as="h2" className="type-headline">
              <span id="visit-title">{visitIntro.title}</span>
            </SplitReveal>
          </div>

          <ClipReveal className="dark relative aspect-4/3 overflow-hidden rounded-4xl border">
            <Photo
              image={visitIntro.photo}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              maxWidth={1200}
              className="object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-4 bg-linear-to-t from-background via-background/80 to-transparent p-6 pt-20">
              <p className="type-body flex items-start gap-2 text-foreground">
                <MapPinIcon aria-hidden="true" className="mt-1 size-4 shrink-0 text-muted-foreground" />
                <span>{shop.address}</span>
              </p>
              {/* Outline: the header's "Book a chair" is the one brass button in this viewport. */}
              <Button
                variant="outline"
                render={<a href={shop.mapsUrl} target="_blank" rel="noopener noreferrer" />}
                nativeButton={false}
              >
                <NavigationIcon data-icon="inline-start" />
                {visitIntro.directions}
                <span className="sr-only"> (opens Google Maps)</span>
              </Button>
            </div>
          </ClipReveal>
        </div>

        <div className="flex flex-col gap-12 md:pt-24">
          <Hours />
          <Contact />
        </div>
      </div>
    </section>
  )
}

function Hours() {
  const status = useOpenStatus()
  const badgeRef = React.useRef<HTMLDivElement>(null)

  // Status badge pulses once when it comes into view.
  useMotion(badgeRef, ({ reduce }) => {
    const el = badgeRef.current
    if (!el || reduce) return
    gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play complete none none" } })
      .to(el, { scale: 1.06, duration: 0.25, ease: "power2.out" })
      .to(el, { scale: 1, duration: 0.4, ease: "power2.inOut" })
  })

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="type-title">{visitIntro.hoursTitle}</h3>
        <div ref={badgeRef}>
          <Badge variant="outline" className="type-caption">
            <OpenStatus />
          </Badge>
        </div>
      </div>
      <Reveal as="ul" stagger className="flex flex-col">
        {DAYS.map((day) => {
          const h = shop.hours[day]
          const isToday = status?.today === day
          return (
            <li
              key={day}
              className={cn(
                "type-body flex items-center justify-between gap-4 border-b py-3 tabular-nums",
                isToday ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <span className="flex items-center gap-2">
                <span className={cn(isToday && "font-medium text-brand")}>{DAY_LABEL[day]}</span>
                {isToday && <Badge variant="secondary">Today</Badge>}
              </span>
              <span className={cn(isToday && "font-medium")}>
                {h ? `${formatTime(h.open)} – ${formatTime(h.close)}` : "Closed"}
              </span>
            </li>
          )
        })}
      </Reveal>
    </div>
  )
}

function Contact() {
  return (
    <div className="flex flex-col gap-5">
      <h3 className="type-title">{visitIntro.contactTitle}</h3>
      <Reveal stagger className="flex flex-wrap gap-3">
        <Button
          variant="outline"
          render={<a href={`https://wa.me/${shop.whatsapp}`} target="_blank" rel="noopener noreferrer" />}
          nativeButton={false}
        >
          <MessageCircleIcon data-icon="inline-start" />
          {visitIntro.whatsapp}
        </Button>
        <Button variant="outline" render={<a href={`tel:${shop.phone}`} />} nativeButton={false}>
          <PhoneIcon data-icon="inline-start" />
          {visitIntro.call} {formatPhone(shop.phone)}
        </Button>
      </Reveal>
      {shop.mpesaTill && <MpesaTill till={shop.mpesaTill} />}
    </div>
  )
}

function MpesaTill({ till }: { till: string }) {
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) return
    const id = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(id)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(till)
      setCopied(true)
    } catch {
      // Clipboard blocked (e.g. insecure context): the number is on screen to read.
    }
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-4xl border p-5">
      <div className="flex flex-col gap-1">
        <span className="type-eyebrow text-muted-foreground">{visitIntro.mpesaLabel}</span>
        <span className="type-title tabular-nums">{till}</span>
        <span className="type-caption text-muted-foreground">{visitIntro.mpesaNote}</span>
      </div>
      <Button variant="outline" onClick={copy} aria-label={copied ? "Till number copied" : "Copy till number"}>
        {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
        <span aria-hidden="true">{copied ? "Copied" : "Copy"}</span>
      </Button>
      <span className="sr-only" aria-live="polite">
        {copied ? "Till number copied" : ""}
      </span>
    </div>
  )
}
