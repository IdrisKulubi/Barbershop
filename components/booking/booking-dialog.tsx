"use client"

import * as React from "react"
import { CopyIcon, MessageCircleIcon, PhoneIcon } from "lucide-react"
import { toast } from "sonner"

import type { BookingOptions } from "@/components/booking/booking-provider"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Toaster } from "@/components/ui/sonner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  addDays,
  buildBookingMessage,
  formatDateKey,
  isBookableDay,
  keyToLocalDate,
  localDateToKey,
  normalizeKenyanPhone,
  shopToday,
  slotsFor,
  BOOKING_WINDOW_DAYS,
  whatsappLink,
} from "@/lib/booking"
import { barbers, bookingCopy as copy, services, shop } from "@/lib/content"
import { formatDuration, formatPrice, formatPhone, formatTime } from "@/lib/format"
import { gsap } from "@/lib/gsap"
import { media } from "@/lib/motion"

const DESKTOP = "(min-width: 768px)"

function useMediaQuery(query: string) {
  return React.useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", cb)
      return () => mql.removeEventListener("change", cb)
    },
    () => window.matchMedia(query).matches,
    () => false
  )
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  options: BookingOptions
  flowKey: number
}

/** Dialog on md+, bottom Drawer on phones. Same flow inside. */
export function BookingDialog({ open, onOpenChange, options, flowKey }: Props) {
  const desktop = useMediaQuery(DESKTOP)
  // Opened from code, not a Trigger, so tell the popup where focus goes back to. (Falls back to the default.)
  const finalFocus = React.useCallback(() => {
    const el = options.opener
    return el && el.isConnected ? el : true
  }, [options.opener])
  const flow = <BookingFlow key={flowKey} options={options} onDone={() => onOpenChange(false)} />

  return (
    <>
      {desktop ? (
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent finalFocus={finalFocus} className="flex max-h-[90svh] flex-col gap-0 p-0 sm:max-w-lg">
            <DialogHeader className="px-6 pt-6">
              <DialogTitle className="type-title">{copy.title}</DialogTitle>
              <DialogDescription className="type-body">{copy.description}</DialogDescription>
            </DialogHeader>
            {flow}
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent finalFocus={finalFocus}>
            <DrawerHeader className="text-left">
              <DrawerTitle className="type-title">{copy.title}</DrawerTitle>
              <DrawerDescription className="type-body">{copy.description}</DrawerDescription>
            </DrawerHeader>
            {flow}
          </DrawerContent>
        </Drawer>
      )}
      <Toaster position={desktop ? "bottom-right" : "top-center"} />
    </>
  )
}

const STEPS = copy.steps.length

function BookingFlow({ options, onDone }: { options: BookingOptions; onDone: () => void }) {
  const preselected = services.some((s) => s.id === options.serviceId) ? options.serviceId! : ""
  const [step, setStep] = React.useState(preselected ? 1 : 0)
  const [serviceId, setServiceId] = React.useState(preselected)
  const [barberId, setBarberId] = React.useState(
    barbers.some((b) => b.id === options.barberId) ? options.barberId! : "any"
  )
  const [dateKey, setDateKey] = React.useState("")
  const [time, setTime] = React.useState("")
  const [name, setName] = React.useState("")
  const [phone, setPhone] = React.useState("")
  const [showErrors, setShowErrors] = React.useState(false)

  // "Now" is fixed when the flow opens: good enough for a few minutes of booking, and keeps renders pure.
  const [now] = React.useState(() => new Date())
  const tz = shop.timezone
  const today = shopToday(now, tz)

  const service = services.find((s) => s.id === serviceId)
  const barber = barbers.find((b) => b.id === barberId)
  const slots = React.useMemo(
    () => (service && dateKey ? slotsFor(dateKey, { hours: shop.hours, now, timeZone: tz, durationMin: service.durationMin }) : []),
    [service, dateKey, now, tz]
  )
  const phoneE164 = normalizeKenyanPhone(phone)
  const nameOk = name.trim().length >= 2

  // A changed service can invalidate the chosen time (longer service no longer fits).
  const timeOk = !!time && slots.some((s) => s.time === time && !s.disabled)

  const canContinue = [!!service, !!dateKey, timeOk, true, true][step]

  const message =
    service && dateKey && timeOk && phoneE164 && nameOk
      ? buildBookingMessage({
          service,
          barber: barber ? { name: barber.name } : undefined,
          dateKey,
          time,
          name,
          phone: phoneE164,
        })
      : ""

  function next() {
    if (step === 3) {
      if (!nameOk || !phoneE164) {
        setShowErrors(true)
        // Move focus to the first invalid field so screen readers hear its error.
        const id = !nameOk ? "booking-name" : "booking-phone"
        requestAnimationFrame(() => document.getElementById(id)?.focus())
        return
      }
    }
    setStep((s) => Math.min(STEPS - 1, s + 1))
  }

  // ---------- Motion: step slide/fade + progress bar ----------
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const barRef = React.useRef<HTMLDivElement>(null)
  const dir = React.useRef(1)
  const prevStep = React.useRef(step)

  React.useLayoutEffect(() => {
    dir.current = step >= prevStep.current ? 1 : -1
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
        { autoAlpha: 0, x: 16 * dir.current },
        { autoAlpha: 1, x: 0, duration: 0.25, ease: "power3.inOut", overwrite: true }
      )
    }
    // Focus the step heading so keyboard and screen-reader users land on the new step.
    bodyRef.current?.querySelector<HTMLElement>("[data-step-heading]")?.focus({ preventScroll: true })
  }, [step])

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message)
      toast(copy.copied)
    } catch {
      toast(copy.copyFailed)
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Progress */}
      <div className="flex flex-col gap-2 px-6 pt-4">
        <p className="type-caption text-muted-foreground" aria-live="polite">
          Step {step + 1} of {STEPS}: {copy.steps[step]}
        </p>
        <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div ref={barRef} className="h-full origin-left rounded-full bg-foreground" style={{ transform: `scaleX(${(step + 1) / STEPS})` }} />
        </div>
      </div>

      {/* Step body (scrolls) */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-6">
        <div ref={bodyRef}>
          {step === 0 && (
            <div className="flex flex-col gap-8">
              <FieldSet>
                <FieldLegend data-step-heading tabIndex={-1} className="type-body font-medium outline-none">
                  {copy.serviceLegend}
                </FieldLegend>
                <ToggleGroup
                  orientation="vertical"
                  variant="outline"
                  spacing={2}
                  className="w-full"
                  value={serviceId ? [serviceId] : []}
                  onValueChange={(v: string[]) => setServiceId(v[0] ?? "")}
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
              <FieldSet>
                <FieldLegend className="type-body font-medium">{copy.barberLegend}</FieldLegend>
                <ToggleGroup
                  variant="outline"
                  spacing={2}
                  className="flex-wrap"
                  value={[barberId]}
                  onValueChange={(v: string[]) => v[0] && setBarberId(v[0])}
                  aria-label={copy.barberLegend}
                >
                  <ToggleGroupItem value="any" className="h-11">{copy.anyBarber}</ToggleGroupItem>
                  {barbers.map((b) => (
                    <ToggleGroupItem key={b.id} value={b.id} className="h-11">
                      {b.name}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </FieldSet>
            </div>
          )}

          {step === 1 && (
            <FieldSet>
              <FieldLegend data-step-heading tabIndex={-1} className="type-body font-medium outline-none">
                {copy.dateLegend}
              </FieldLegend>
              <Calendar
                mode="single"
                className="mx-auto [--cell-size:--spacing(11)]"
                selected={dateKey ? keyToLocalDate(dateKey) : undefined}
                onSelect={(d) => {
                  setDateKey(d ? localDateToKey(d) : "")
                  setTime("")
                }}
                defaultMonth={keyToLocalDate(dateKey || today)}
                startMonth={keyToLocalDate(today)}
                endMonth={keyToLocalDate(addDays(today, BOOKING_WINDOW_DAYS))}
                disabled={(d) => !isBookableDay(localDateToKey(d), { hours: shop.hours, now, timeZone: tz })}
                weekStartsOn={1}
              />
            </FieldSet>
          )}

          {step === 2 && (
            <FieldSet>
              <FieldLegend data-step-heading tabIndex={-1} className="type-body font-medium outline-none">
                {copy.timeLegend} · {formatDateKey(dateKey)}
              </FieldLegend>
              {slots.some((s) => !s.disabled) ? (
                <ToggleGroup
                  variant="outline"
                  spacing={2}
                  className="grid w-full grid-cols-3 sm:grid-cols-4"
                  value={time ? [time] : []}
                  onValueChange={(v: string[]) => setTime(v[0] ?? "")}
                  aria-label={copy.timeLegend}
                >
                  {slots.map((s) => (
                    <ToggleGroupItem key={s.time} value={s.time} disabled={s.disabled} className="h-11">
                      {formatTime(s.time)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              ) : (
                <p className="type-body text-muted-foreground">{copy.noSlots}</p>
              )}
            </FieldSet>
          )}

          {step === 3 && (
            <FieldGroup>
              <h3 data-step-heading tabIndex={-1} className="type-body font-medium outline-none">
                {copy.steps[3]}
              </h3>
              <Field data-invalid={showErrors && !nameOk ? true : undefined}>
                <FieldLabel htmlFor="booking-name">{copy.nameLabel}</FieldLabel>
                <Input
                  id="booking-name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={showErrors && !nameOk}
                  aria-describedby={showErrors && !nameOk ? "booking-name-error" : undefined}
                />
                {showErrors && !nameOk && <FieldError id="booking-name-error">{copy.nameError}</FieldError>}
              </Field>
              <Field data-invalid={showErrors && !phoneE164 ? true : undefined}>
                <FieldLabel htmlFor="booking-phone">{copy.phoneLabel}</FieldLabel>
                <Input
                  id="booking-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  aria-invalid={showErrors && !phoneE164}
                  aria-describedby={showErrors && !phoneE164 ? "booking-phone-error" : "booking-phone-hint"}
                />
                {showErrors && !phoneE164 ? (
                  <FieldError id="booking-phone-error">{copy.phoneError}</FieldError>
                ) : (
                  <FieldDescription id="booking-phone-hint">{copy.phoneHint}</FieldDescription>
                )}
              </Field>
            </FieldGroup>
          )}

          {step === 4 && service && (
            <div className="flex flex-col gap-5">
              <h3 data-step-heading tabIndex={-1} className="type-body font-medium outline-none">
                Check and send
              </h3>
              <dl className="type-body grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-3xl border p-5">
                <dt className="text-muted-foreground">Service</dt>
                <dd>
                  {service.name} · <span className="text-brand">{formatPrice(service.priceKsh)}</span>
                </dd>
                <dt className="text-muted-foreground">With</dt>
                <dd>{barber?.name ?? copy.anyBarber}</dd>
                <dt className="text-muted-foreground">When</dt>
                <dd>
                  {formatDateKey(dateKey)}, {formatTime(time)}
                </dd>
                <dt className="text-muted-foreground">Name</dt>
                <dd>{name.trim()}</dd>
                <dt className="text-muted-foreground">Phone</dt>
                <dd>{phoneE164 && formatPhone(phoneE164)}</dd>
              </dl>
              <p className="type-caption text-muted-foreground">{copy.reviewNote}</p>
              <div className="flex flex-col gap-3">
                <Button
                  size="lg"
                  nativeButton={false}
                  render={<a href={whatsappLink(shop.whatsapp, message)} target="_blank" rel="noopener noreferrer" />}
                  onClick={() => {
                    toast(copy.toastSent)
                    onDone()
                  }}
                >
                  <MessageCircleIcon data-icon="inline-start" />
                  {copy.send}
                  <span className="sr-only"> (opens WhatsApp)</span>
                </Button>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="outline" nativeButton={false} render={<a href={`tel:${shop.phone}`} />}>
                    <PhoneIcon data-icon="inline-start" />
                    {copy.call}
                  </Button>
                  <Button variant="outline" onClick={copyMessage}>
                    <CopyIcon data-icon="inline-start" />
                    {copy.copy}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer nav */}
      {step < STEPS - 1 && (
        <div className="flex items-center justify-between gap-3 border-t px-6 py-4">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            {copy.back}
          </Button>
          {/* The one brass button in the dialog (the page behind is covered). */}
          <Button onClick={next} disabled={!canContinue}>
            {copy.next}
          </Button>
        </div>
      )}
      {step === STEPS - 1 && (
        <div className="flex items-center border-t px-6 py-4">
          <Button variant="ghost" onClick={() => setStep(3)}>
            {copy.back}
          </Button>
        </div>
      )}
    </div>
  )
}
