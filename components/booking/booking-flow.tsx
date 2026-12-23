"use client"

import * as React from "react"
import { PhoneIcon, UsersIcon } from "lucide-react"

import { BookedPanel } from "@/components/booking/booked-panel"
import type { BookingOptions } from "@/components/booking/booking-provider"
import { useFreeTimes } from "@/components/booking/use-free-times"
import { Photo } from "@/components/site/photo"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { createBooking } from "@/lib/actions/bookings"
import { nearestTimes } from "@/lib/availability"
import {
  addDays,
  BOOKING_WINDOW_DAYS,
  formatDateKey,
  isBookableDay,
  keyToLocalDate,
  localDateToKey,
  normalizeKenyanPhone,
  shopToday,
} from "@/lib/booking"
import type { BookingView } from "@/lib/bookings"
import { bookingCopy as copy, shop, type Service } from "@/lib/content"
import type { TeamMember } from "@/lib/data/team"
import { formatDuration, formatPrice, formatTime, initials } from "@/lib/format"
import { gsap } from "@/lib/gsap"
import { media } from "@/lib/motion"

const SERVICE = 0
const PERSON = 1
const DAY = 2
const TIME = 3
const DETAILS = 4
const STEPS = copy.steps.length

/** 128 random bits. (crypto.randomUUID needs https, which a phone testing over Wi-Fi doesn't have.) */
const newRequestId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("")

type Props = { team: TeamMember[]; services: Service[]; options: BookingOptions; onDone: () => void }

export function BookingFlow({ team, services, options, onDone }: Props) {
  const preselected = services.some((s) => s.id === options.serviceId) ? options.serviceId! : ""
  // Came from someone's own "Book" button: no need to ask who.
  const knownPerson = team.some((b) => b.id === options.barberId)

  const [step, setStep] = React.useState(preselected ? PERSON : SERVICE)
  const [serviceId, setServiceId] = React.useState(preselected)
  const [person, setPerson] = React.useState(knownPerson ? options.barberId! : "any")
  const [dateKey, setDateKey] = React.useState("")
  const [time, setTime] = React.useState("")
  const [goneTime, setGoneTime] = React.useState("")
  const [name, setName] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [note, setNote] = React.useState("")
  const [trap, setTrap] = React.useState("")
  const [showErrors, setShowErrors] = React.useState(false)
  const [problem, setProblem] = React.useState<"refused" | "failed">()
  const [booked, setBooked] = React.useState<{ booking: BookingView; token: string }>()
  const [pending, start] = React.useTransition()

  // "Now" is fixed when the flow opens: good enough for a few minutes, and the server checks again.
  const [now] = React.useState(() => new Date())
  const today = shopToday(now, shop.timezone)

  const service = services.find((s) => s.id === serviceId)
  const personName = team.find((b) => b.id === person)?.name ?? copy.anyBarber
  const { times, failed, reload } = useFreeTimes({ service: serviceId, with: person, day: dateKey }, step === TIME)

  const phoneOk = normalizeKenyanPhone(phone) !== null
  const nameOk = name.trim().length >= 2
  const canContinue = [!!service, true, !!dateKey, !!time && !!times?.includes(time), true][step]

  function choose(what: () => void) {
    what()
    setTime("")
    setGoneTime("")
  }

  function next() {
    if (step === DETAILS) return submit()
    setStep(step === SERVICE && knownPerson ? DAY : step + 1)
  }

  // The same details keep the same id, so trying again after a bad connection can't book twice.
  const request = React.useRef({ details: "", id: "" })

  function submit() {
    if (!nameOk || !phoneOk) {
      setShowErrors(true)
      // Once the errors are on screen, move focus to the first one so screen readers hear it.
      setTimeout(() => document.getElementById(!nameOk ? "booking-name" : "booking-phone")?.focus())
      return
    }
    const details = { serviceId, person, dateKey, time, name, phone, note, trap }
    const signature = JSON.stringify(details)
    if (request.current.details !== signature) request.current = { details: signature, id: newRequestId() }

    setProblem(undefined)
    start(async () => {
      const result = await createBooking({ ...details, requestId: request.current.id }).catch(
        () => ({ ok: false, reason: "failed" }) as const
      )
      if (result.ok) {
        setBooked(result)
      } else if (result.reason === "taken") {
        setGoneTime(time)
        setTime("")
        reload()
        setStep(TIME)
      } else {
        setProblem(result.reason === "failed" ? "failed" : "refused")
      }
    })
  }

  // ---------- Motion: step slide/fade + progress bar ----------
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const barRef = React.useRef<HTMLDivElement>(null)
  const prevStep = React.useRef(step)

  React.useLayoutEffect(() => {
    const dir = step >= prevStep.current ? 1 : -1
    prevStep.current = step
    const reduce = window.matchMedia(media.reduce).matches
    const progress = (step + 1) / STEPS
    if (barRef.current) {
      if (reduce) gsap.set(barRef.current, { scaleX: progress })
      else gsap.to(barRef.current, { scaleX: progress, duration: 0.25, ease: "power3.inOut", overwrite: true })
    }
    if (bodyRef.current && !reduce) {
      gsap.fromTo(
        bodyRef.current,
        // Not autoAlpha: it hides the step at first, and a hidden heading can't take focus.
        { opacity: 0, x: 16 * dir },
        { opacity: 1, x: 0, duration: 0.25, ease: "power3.inOut", overwrite: true }
      )
    }
    scrollRef.current?.scrollTo({ top: 0 })
    // Focus the step heading so keyboard and screen-reader users land on the new step.
    bodyRef.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true })
  }, [step])

  if (booked) return <BookedPanel {...booked} onDone={onDone} />

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (canContinue && !pending) next()
      }}
    >
      {/* Progress */}
      <div className="flex flex-col gap-2 px-6 pt-4">
        <p className="type-caption text-muted-foreground" aria-live="polite">
          Step {step + 1} of {STEPS}: {copy.steps[step]}
        </p>
        <div className="h-1 overflow-hidden rounded-full bg-accent" aria-hidden="true">
          <div ref={barRef} className="h-full origin-left rounded-full bg-foreground" style={{ transform: `scaleX(${(step + 1) / STEPS})` }} />
        </div>
      </div>

      {/* Step body (scrolls) */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6">
        <div ref={bodyRef}>
          {step === SERVICE && (
            <FieldSet>
              <StepLegend>{copy.serviceLegend}</StepLegend>
              <ToggleGroup
                orientation="vertical"
                variant="outline"
                spacing={2}
                className="w-full"
                value={serviceId ? [serviceId] : []}
                onValueChange={(v: string[]) => choose(() => setServiceId(v[0] ?? ""))}
                aria-label={copy.serviceLegend}
              >
                {services.map((s) => (
                  <ToggleGroupItem key={s.id} value={s.id} className="h-auto min-h-11 justify-between gap-4 py-3 text-left">
                    <span className="flex flex-col">
                      <span className="type-body text-foreground">{s.name}</span>
                      {s.priceKsh !== undefined && (
                        <span className="type-caption text-muted-foreground">{formatDuration(s.durationMin)}</span>
                      )}
                    </span>
                    <span className={s.priceKsh === undefined ? "type-caption text-muted-foreground" : "type-price text-brand"}>
                      {formatPrice(s.priceKsh)}
                    </span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </FieldSet>
          )}

          {step === PERSON && (
            <FieldSet>
              <StepLegend>{copy.barberLegend}</StepLegend>
              <ToggleGroup
                variant="outline"
                spacing={2}
                className="grid w-full grid-cols-2"
                value={[person]}
                onValueChange={(v: string[]) => v[0] && choose(() => setPerson(v[0]))}
                aria-label={copy.barberLegend}
              >
                <ToggleGroupItem value="any" className="col-span-2 h-auto min-h-16 justify-start gap-3 py-2 text-left">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent">
                    <UsersIcon aria-hidden />
                  </span>
                  <span className="flex flex-col">
                    <span className="type-body text-foreground">{copy.anyBarber}</span>
                    <span className="type-caption text-muted-foreground">{copy.anyBarberHint}</span>
                  </span>
                </ToggleGroupItem>
                {team.map((b) => (
                  <ToggleGroupItem key={b.id} value={b.id} className="h-auto min-h-16 min-w-0 justify-start gap-2 px-3 py-2 text-left">
                    <span aria-hidden className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-accent text-muted-foreground">
                      {b.image ? (
                        <Photo image={{ ...b.image, alt: "" }} width={44} height={44} className="size-full object-cover object-top" />
                      ) : (
                        initials(b.name)
                      )}
                    </span>
                    <span className="type-body truncate text-foreground">{b.name}</span>
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </FieldSet>
          )}

          {step === DAY && (
            <FieldSet>
              <StepLegend>{copy.dateLegend}</StepLegend>
              <Calendar
                mode="single"
                className="mx-auto bg-transparent [--cell-size:--spacing(11)]"
                selected={dateKey ? keyToLocalDate(dateKey) : undefined}
                onSelect={(d) => choose(() => setDateKey(d ? localDateToKey(d) : ""))}
                defaultMonth={keyToLocalDate(dateKey || today)}
                startMonth={keyToLocalDate(today)}
                endMonth={keyToLocalDate(addDays(today, BOOKING_WINDOW_DAYS))}
                disabled={(d) => !isBookableDay(localDateToKey(d), { hours: shop.hours, now, timeZone: shop.timezone })}
                weekStartsOn={1}
              />
            </FieldSet>
          )}

          {step === TIME && (
            <FieldSet>
              <StepLegend>{copy.timeLegend}</StepLegend>
              <p className="type-caption text-muted-foreground">
                {formatDateKey(dateKey)} · {personName}
              </p>
              {goneTime && (
                <Alert>
                  <AlertDescription>{copy.taken}</AlertDescription>
                </Alert>
              )}
              {failed ? (
                <div className="flex flex-col items-start gap-4">
                  <p className="type-body text-muted-foreground">{copy.timesFailed}</p>
                  <Button type="button" variant="outline" onClick={reload}>
                    {copy.retry}
                  </Button>
                </div>
              ) : !times ? (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4" role="status" aria-label="Loading times">
                  {Array.from({ length: 12 }, (_, i) => (
                    <Skeleton key={i} className="h-11 rounded-3xl bg-accent" />
                  ))}
                </div>
              ) : times.length === 0 ? (
                <p className="type-body text-muted-foreground">{copy.noTimes}</p>
              ) : (
                <div className="flex flex-col gap-6">
                  {goneTime && (
                    <TimeGrid title={copy.nearest} times={nearestTimes(times, goneTime)} value={time} onChange={setTime} />
                  )}
                  <TimeGrid title={goneTime ? copy.allTimes : undefined} times={times} value={time} onChange={setTime} />
                  <p className="type-caption text-muted-foreground">{copy.timeNote}</p>
                </div>
              )}
            </FieldSet>
          )}

          {step === DETAILS && service && (
            <FieldGroup>
              <h3 data-step-heading tabIndex={-1} className="sr-only">
                {copy.steps[DETAILS]}
              </h3>
              <div className="flex flex-col gap-1 rounded-3xl border p-5">
                <p className="type-body font-medium">
                  {service.name} · <span className="text-brand">{formatPrice(service.priceKsh)}</span>
                </p>
                <p className="type-body">
                  {formatDateKey(dateKey)}, about {formatTime(time)}
                </p>
                <p className="type-body text-muted-foreground">With {personName === copy.anyBarber ? "anyone available" : personName}</p>
              </div>
              <Field data-invalid={showErrors && !nameOk ? true : undefined}>
                <FieldLabel htmlFor="booking-name">{copy.nameLabel}</FieldLabel>
                <Input
                  id="booking-name"
                  autoComplete="name"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={showErrors && !nameOk}
                  aria-describedby={showErrors && !nameOk ? "booking-name-error" : undefined}
                  className="md:text-base"
                />
                {showErrors && !nameOk && <FieldError id="booking-name-error">{copy.nameError}</FieldError>}
              </Field>
              <Field data-invalid={showErrors && !phoneOk ? true : undefined}>
                <FieldLabel htmlFor="booking-phone">{copy.phoneLabel}</FieldLabel>
                <Input
                  id="booking-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={30}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  aria-invalid={showErrors && !phoneOk}
                  aria-describedby={showErrors && !phoneOk ? "booking-phone-error" : "booking-phone-hint"}
                  className="md:text-base"
                />
                {showErrors && !phoneOk ? (
                  <FieldError id="booking-phone-error">{copy.phoneError}</FieldError>
                ) : (
                  <FieldDescription id="booking-phone-hint">{copy.phoneHint}</FieldDescription>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor="booking-note">{copy.noteLabel}</FieldLabel>
                <Textarea
                  id="booking-note"
                  aria-describedby="booking-note-hint"
                  rows={2}
                  maxLength={200}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="md:text-base"
                />
                <FieldDescription id="booking-note-hint">{copy.noteHint}</FieldDescription>
              </Field>
              {/* A new tab, so the booking they're filling in isn't lost. */}
              <a
                href="/privacy"
                target="_blank"
                className="type-caption inline-flex min-h-11 items-center self-start text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                {copy.privacy}
              </a>
              {/* Bots fill in every field; people never see this one. */}
              <div aria-hidden className="absolute -left-full size-px overflow-hidden">
                <input tabIndex={-1} autoComplete="off" name="fax_number" value={trap} onChange={(e) => setTrap(e.target.value)} />
              </div>
              {problem && (
                <Alert variant="destructive">
                  <AlertDescription>{copy[problem]}</AlertDescription>
                </Alert>
              )}
              {problem && (
                <Button variant="outline" nativeButton={false} render={<a href={`tel:${shop.phone}`} />}>
                  <PhoneIcon data-icon="inline-start" />
                  {copy.call}
                </Button>
              )}
            </FieldGroup>
          )}
        </div>
      </div>

      {/* Footer nav */}
      <div className="flex items-center justify-between gap-3 border-t px-6 py-4">
        <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === SERVICE || pending}>
          {copy.back}
        </Button>
        {/* The one brass button in the dialog (the page behind is covered). */}
        <Button type="submit" disabled={!canContinue || pending}>
          {pending && <Spinner data-icon="inline-start" />}
          {step === DETAILS ? (pending ? copy.booking : copy.book) : copy.next}
        </Button>
      </div>
    </form>
  )
}

function StepLegend({ children }: { children: React.ReactNode }) {
  return (
    <FieldLegend data-step-heading tabIndex={-1} className="type-body font-medium outline-none">
      {children}
    </FieldLegend>
  )
}

type TimeGridProps = { title?: string; times: string[]; value: string; onChange: (time: string) => void }

function TimeGrid({ title, times, value, onChange }: TimeGridProps) {
  return (
    <div className="flex flex-col gap-3">
      {title && <p className="type-caption text-muted-foreground">{title}</p>}
      <ToggleGroup
        variant="outline"
        spacing={2}
        className="grid w-full grid-cols-3 sm:grid-cols-4"
        value={value ? [value] : []}
        onValueChange={(v: string[]) => onChange(v[0] ?? "")}
        aria-label={title ?? copy.timeLegend}
      >
        {times.map((t) => (
          <ToggleGroupItem key={t} value={t} className="h-11">
            {formatTime(t)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
