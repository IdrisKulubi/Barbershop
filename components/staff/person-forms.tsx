"use client"

import * as React from "react"
import Link from "next/link"
import { unstable_rethrow } from "next/navigation"
import { CheckIcon } from "lucide-react"

import { NewLoginCard } from "@/components/staff/new-login-card"
import { TextField } from "@/components/staff/text-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { addPerson, editPerson, giveLogin, resetPassword, setPersonActive, type PersonState } from "@/lib/actions/people"
import type { NewLogin, PersonErrors } from "@/lib/auth/people"

const FAILED = "That didn't work. Check your connection and try again."

// ---------- Pieces ----------

function FormError({ children }: { children?: string }) {
  if (!children) return null
  return (
    <Alert variant="destructive">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

function SubmitButton({ pending, label, busy }: { pending: boolean; label: string; busy: string }) {
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full">
      {pending && <Spinner data-icon="inline-start" />}
      {pending ? busy : label}
    </Button>
  )
}

const NameField = ({ initial, error }: { initial?: string; error?: string }) => (
  <TextField name="name" label="Name" hint="Clients see this on the site." initial={initial} error={error} autoComplete="off" required maxLength={40} />
)

function LoginFields({ initial, errors }: { initial?: { username: string; phone: string }; errors?: PersonErrors }) {
  return (
    <>
      <TextField
        name="username"
        label="Username"
        hint="Small letters, no spaces. They log in with this or their phone number."
        initial={initial?.username}
        error={errors?.username}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        maxLength={32}
      />
      <TextField
        name="phone"
        label="Phone number (optional)"
        hint="Only you can see it."
        initial={initial?.phone}
        error={errors?.phone}
        type="tel"
        inputMode="tel"
        autoComplete="off"
        maxLength={20}
      />
    </>
  )
}

function BookableField({ initial }: { initial: boolean }) {
  const id = React.useId()
  const [checked, setChecked] = React.useState(initial)
  return (
    // The whole card is the tap target.
    <FieldLabel htmlFor={id}>
      <Field orientation="horizontal">
        <Checkbox
          id={id}
          name="isBookable"
          checked={checked}
          onCheckedChange={setChecked}
          aria-labelledby={`${id}-label`}
          aria-describedby={`${id}-hint`}
        />
        <FieldContent>
          <FieldTitle id={`${id}-label`}>Show on the site</FieldTitle>
          <FieldDescription id={`${id}-hint`}>Clients can see and choose them.</FieldDescription>
        </FieldContent>
      </Field>
    </FieldLabel>
  )
}

// ---------- Add ----------

export function AddPersonForm() {
  const [state, action, pending] = React.useActionState<PersonState, FormData>(addPerson, {})

  if (state.login) {
    return (
      <NewLoginCard login={state.login}>
        <Button variant="outline" size="lg" nativeButton={false} render={<Link href="/admin/people" />}>
          Done
        </Button>
      </NewLoginCard>
    )
  }
  return (
    <form action={action} className="flex flex-col gap-6">
      <FormError>{state.errors?.form}</FormError>
      <FieldGroup>
        <NameField error={state.errors?.name} />
        <LoginFields errors={state.errors} />
        <BookableField initial />
      </FieldGroup>
      <SubmitButton pending={pending} label="Add person" busy="Adding…" />
    </form>
  )
}

// ---------- Edit ----------

type EditProps = {
  providerId: string
  name: string
  isBookable: boolean
  login: { username: string; phone: string } | null
}

export function EditPersonForm({ providerId, name, isBookable, login }: EditProps) {
  const [state, action, pending] = React.useActionState<PersonState, FormData>(editPerson, {})

  return (
    <form action={action} className="flex flex-col gap-6">
      <input type="hidden" name="providerId" value={providerId} />
      <FormError>{state.errors?.form}</FormError>
      <FieldGroup>
        <NameField initial={name} error={state.errors?.name} />
        {login && <LoginFields initial={login} errors={state.errors} />}
        <BookableField initial={isBookable} />
      </FieldGroup>
      <SubmitButton pending={pending} label="Save changes" busy="Saving…" />
      {!!state.saved && !pending && (
        <Alert key={state.saved} role="status">
          <CheckIcon />
          <AlertDescription>Saved.</AlertDescription>
        </Alert>
      )}
    </form>
  )
}

// ---------- Login: create, reset, switch off ----------

type LoginProps = { providerId: string; name: string; hasLogin: boolean; isActive: boolean }

/** One component for every state, so a new password stays on screen while the page behind it refreshes. */
export function LoginSection({ providerId, name, hasLogin, isActive }: LoginProps) {
  const [created, createAction, creating] = React.useActionState<PersonState, FormData>(giveLogin, {})
  const [reset, setReset] = React.useState<NewLogin>()
  const [closed, setClosed] = React.useState(false)
  const [error, setError] = React.useState<string>()
  const [pending, start] = React.useTransition()

  const login = reset ?? created.login
  if (login && !closed) {
    return (
      <NewLoginCard key={login.password} login={login}>
        <Button type="button" variant="outline" size="lg" onClick={() => setClosed(true)}>
          Done
        </Button>
      </NewLoginCard>
    )
  }

  if (!hasLogin) {
    return (
      <form action={createAction} className="flex flex-col gap-6">
        <input type="hidden" name="providerId" value={providerId} />
        <FormError>{created.errors?.form}</FormError>
        <FieldGroup>
          <LoginFields errors={created.errors} />
        </FieldGroup>
        <Button type="submit" variant="outline" size="lg" disabled={creating} className="w-full">
          {creating && <Spinner data-icon="inline-start" />}
          {creating ? "Creating…" : "Create login"}
        </Button>
      </form>
    )
  }

  const run = (work: () => Promise<void>) =>
    start(async () => {
      setError(undefined)
      try {
        await work()
      } catch (e) {
        unstable_rethrow(e) // signed out meanwhile: let the redirect happen
        setError(FAILED)
      }
    })
  const switchTo = (active: boolean) =>
    run(async () => {
      const result = await setPersonActive(providerId, active)
      if (!result.ok) setError(result.errors.form ?? FAILED)
    })
  const newPassword = () =>
    run(async () => {
      const result = await resetPassword(providerId)
      if (!result.ok) return setError(result.errors.form ?? FAILED)
      setClosed(false)
      setReset(result.login)
    })

  return (
    <div className="flex flex-col gap-3">
      <FormError>{error}</FormError>
      {isActive ? (
        <>
          <Confirm
            trigger="Reset password"
            title={`Reset ${name}'s password?`}
            body="You'll get a new temporary password to send them. They'll be logged out on every device."
            confirm="Reset password"
            pending={pending}
            onConfirm={newPassword}
          />
          <Confirm
            destructive
            trigger="Switch off"
            title={`Switch off ${name}?`}
            body="They'll be logged out, can't log in, and won't be on the site. You can switch them on again any time."
            confirm="Switch off"
            pending={pending}
            onConfirm={() => switchTo(false)}
          />
        </>
      ) : (
        <Button type="button" variant="outline" size="lg" disabled={pending} onClick={() => switchTo(true)} className="w-full">
          {pending && <Spinner data-icon="inline-start" />}
          Switch on
        </Button>
      )}
    </div>
  )
}

type ConfirmProps = {
  trigger: string
  title: string
  body: string
  confirm: string
  destructive?: boolean
  pending: boolean
  onConfirm: () => void
}

function Confirm({ trigger, title, body, confirm, destructive, pending, onConfirm }: ConfirmProps) {
  return (
    <Dialog>
      <DialogTrigger
        disabled={pending}
        render={<Button type="button" variant={destructive ? "destructive" : "outline"} size="lg" className="w-full" />}
      >
        {pending && <Spinner data-icon="inline-start" />}
        {trigger}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <DialogClose render={<Button variant={destructive ? "destructive" : "default"} />} onClick={onConfirm}>
            {confirm}
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
