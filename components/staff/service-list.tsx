"use client"

import * as React from "react"
import { ChevronRightIcon } from "lucide-react"
import { toast } from "sonner"

import { FormError, SubmitButton } from "@/components/staff/form-bits"
import { TextField } from "@/components/staff/text-field"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Toaster } from "@/components/ui/sonner"
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { saveService, type ServiceState } from "@/lib/actions/admin"
import { formatDuration, formatPrice } from "@/lib/format"

export type ServiceItem = { id: string; name: string; durationMin: number; priceKsh: number | null; isActive: boolean }

export function ServiceList({ services }: { services: ServiceItem[] }) {
  return (
    <>
      <ul className="flex flex-col divide-y rounded-4xl border bg-card">
        {services.map((s) => (
          <li key={s.id} className="first:*:rounded-t-4xl last:*:rounded-b-4xl">
            <ServiceRow service={s} />
          </li>
        ))}
      </ul>
      <Toaster position="top-center" />
    </>
  )
}

function ServiceRow({ service: s }: { service: ServiceItem }) {
  const [open, setOpen] = React.useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="flex min-h-20 w-full items-center gap-4 px-5 py-3 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30 active:bg-muted">
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="type-body font-medium">{s.name}</span>
          <span className="type-caption text-muted-foreground">
            {formatPrice(s.priceKsh ?? undefined)} · About {formatDuration(s.durationMin)}
          </span>
        </span>
        {!s.isActive && <Badge variant="outline">Off</Badge>}
        <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{s.name}</DialogTitle>
          <DialogDescription>Bookings already made keep their old price.</DialogDescription>
        </DialogHeader>
        <ServiceForm
          service={s}
          onSaved={() => {
            setOpen(false)
            toast(`${s.name} saved`)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function ServiceForm({ service: s, onSaved }: { service: ServiceItem; onSaved: () => void }) {
  const id = React.useId()
  const [isOn, setOn] = React.useState(s.isActive)
  const [{ errors }, action, pending] = React.useActionState<ServiceState, FormData>(async (prev, form) => {
    const next = await saveService(prev, form)
    if (!next.errors) onSaved()
    return next
  }, {})
  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="serviceId" value={s.id} />
      <FormError>{errors?.form}</FormError>
      <FieldGroup>
        <TextField
          name="price"
          label="Price in KSh"
          hint="Leave empty to show “Ask for price”."
          initial={s.priceKsh?.toString()}
          error={errors?.price}
          inputMode="numeric"
          autoComplete="off"
          maxLength={12}
        />
        <TextField
          name="minutes"
          label="Usual minutes"
          hint="A guide for clients. Running over is fine."
          initial={String(s.durationMin)}
          error={errors?.minutes}
          inputMode="numeric"
          autoComplete="off"
          required
          maxLength={3}
        />
        <FieldLabel htmlFor={id}>
          <Field orientation="horizontal">
            <Checkbox id={id} name="isActive" checked={isOn} onCheckedChange={setOn} aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`} />
            <FieldContent>
              <FieldTitle id={`${id}-label`}>Clients can book it</FieldTitle>
              <FieldDescription id={`${id}-hint`}>Turn off to hide it from the site.</FieldDescription>
            </FieldContent>
          </Field>
        </FieldLabel>
      </FieldGroup>
      <SubmitButton pending={pending} label="Save" busy="Saving…" />
    </form>
  )
}
