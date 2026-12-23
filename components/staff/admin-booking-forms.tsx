"use client"

import * as React from "react"
import { unstable_rethrow } from "next/navigation"
import { CheckIcon, Undo2Icon } from "lucide-react"

import { Confirm, FormError, SAVE_FAILED, SelectField, SubmitButton, type Choice } from "@/components/staff/form-bits"
import { TextField } from "@/components/staff/text-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { addBooking, changeBooking, moveUpcomingToGeneral, removeClient, setBookingStatus, type BookingState } from "@/lib/actions/admin"
import type { AdminBookingDetail } from "@/lib/admin-bookings"

function WhenFields({ date, time, errors }: { date: string; time: string; errors: BookingState["errors"] }) {
  return (
    <div className="grid grid-cols-2 items-start gap-3">
      <TextField name="date" label="Day" type="date" initial={date} error={errors?.date} required />
      <TextField name="time" label="Time" type="time" initial={time} error={errors?.time} required />
    </div>
  )
}

function NoteField({ error }: { error?: string }) {
  const id = React.useId()
  const [value, setValue] = React.useState("")
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>Note (optional)</FieldLabel>
      <Textarea
        id={id}
        name="note"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        maxLength={200}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && `${id}-error`}
        className="md:text-base"
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

type AddProps = { services: Choice[]; people: Choice[]; date: string; time: string }

export function AddBookingForm({ services, people, date, time }: AddProps) {
  const [{ errors }, action, pending] = React.useActionState<BookingState, FormData>(addBooking, {})
  return (
    <form action={action} className="flex flex-col gap-6">
      <FormError>{errors?.form}</FormError>
      <FieldGroup>
        <TextField name="name" label="Client's name" error={errors?.name} autoComplete="off" required maxLength={80} />
        <TextField
          name="phone"
          label="Client's phone"
          error={errors?.phone}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          placeholder="0712 345 678"
          required
          maxLength={20}
        />
        <SelectField name="service" label="Service" choices={services} error={errors?.service} />
        <SelectField name="person" label="With" choices={people} initial="general" error={errors?.person} />
        <WhenFields date={date} time={time} errors={errors} />
        <NoteField error={errors?.note} />
      </FieldGroup>
      <SubmitButton pending={pending} label="Add booking" busy="Adding…" />
    </form>
  )
}

export function ChangeBookingForm({ booking, people }: { booking: AdminBookingDetail; people: Choice[] }) {
  const [state, action, pending] = React.useActionState<BookingState, FormData>(changeBooking, {})
  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="bookingId" value={booking.id} />
      <FormError>{state.errors?.form}</FormError>
      <FieldGroup>
        <SelectField name="person" label="With" choices={people} initial={booking.personId ?? "general"} error={state.errors?.person} />
        <WhenFields date={booking.dateKey} time={booking.time} errors={state.errors} />
      </FieldGroup>
      <SubmitButton pending={pending} label="Save changes" busy="Saving…" />
      {!!state.saved && !pending && (
        <Alert key={state.saved} role="status">
          <CheckIcon />
          <AlertDescription>Saved. Let the client know if their day or time changed.</AlertDescription>
        </Alert>
      )}
    </form>
  )
}

/** Runs an action that answers with an error message, or null when it worked. */
function useRun() {
  const [error, setError] = React.useState<string | null>(null)
  const [pending, start] = React.useTransition()
  const run = (work: () => Promise<string | null>) =>
    start(async () => {
      setError(null)
      try {
        setError(await work())
      } catch (e) {
        unstable_rethrow(e) // signed out meanwhile: let the redirect happen
        setError(SAVE_FAILED)
      }
    })
  return { error, pending, run }
}

export function BookingStatusButtons({ booking: b }: { booking: AdminBookingDetail }) {
  const { error, pending, run } = useRun()
  const set = (status: AdminBookingDetail["status"]) => run(() => setBookingStatus(b.id, status))
  return (
    <div className="flex flex-col gap-3">
      <FormError>{error ?? undefined}</FormError>
      {b.status !== "booked" ? (
        <Button variant="outline" size="lg" disabled={pending} onClick={() => set("booked")} className="w-full">
          <Undo2Icon data-icon="inline-start" />
          Put back to booked
        </Button>
      ) : (
        <>
          {b.canMark && (
            <div className="flex gap-3">
              <Button variant="secondary" size="lg" disabled={pending} onClick={() => set("done")} className="flex-1">
                <CheckIcon data-icon="inline-start" />
                Done
              </Button>
              {b.started && (
                <Button variant="outline" size="lg" disabled={pending} onClick={() => set("no_show")} className="flex-1">
                  No-show
                </Button>
              )}
            </div>
          )}
          <Confirm
            destructive
            trigger="Cancel booking"
            title={`Cancel ${b.clientName}'s booking?`}
            body="The client isn't told automatically, so call them first."
            confirm="Cancel booking"
            dismiss="Keep it"
            pending={pending}
            onConfirm={() => set("cancelled")}
          />
        </>
      )}
    </div>
  )
}

export function MoveToGeneral({ providerId, name, count }: { providerId: string; name: string; count: number }) {
  const { error, pending, run } = useRun()
  return (
    <>
      <FormError>{error ?? undefined}</FormError>
      <Confirm
        trigger="Move all to General"
        title={`Move ${count === 1 ? "this booking" : `all ${count} bookings`} to General?`}
        body={`${name} won't see them any more. Whoever is free can take them. If a client asked for ${name}, let them know.`}
        confirm="Move to General"
        pending={pending}
        onConfirm={() => run(() => moveUpcomingToGeneral(providerId))}
      />
    </>
  )
}

export function RemoveClient({ bookingId }: { bookingId: string }) {
  const { error, pending, run } = useRun()
  return (
    <div className="flex flex-col gap-3">
      <FormError>{error ?? undefined}</FormError>
      <Confirm
        destructive
        trigger="Remove details"
        title="Remove this client's details?"
        body="Their name, phone number and notes go from all bookings made with this number. The bookings still count in your numbers. This can't be undone."
        confirm="Remove details"
        pending={pending}
        onConfirm={() => run(() => removeClient(bookingId))}
      />
    </div>
  )
}
