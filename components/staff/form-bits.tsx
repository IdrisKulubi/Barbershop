"use client"

import * as React from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"

// Shared by the admin's forms.

export const SAVE_FAILED = "That didn't work. Check your connection and try again."

export function FormError({ children }: { children?: string }) {
  if (!children) return null
  return (
    <Alert variant="destructive">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

export function SubmitButton({ pending, label, busy }: { pending: boolean; label: string; busy: string }) {
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full">
      {pending && <Spinner data-icon="inline-start" />}
      {pending ? busy : label}
    </Button>
  )
}

export type Choice = { value: string; label: string }

export function ChoiceSelect({ choices, className, ...props }: { choices: Choice[]; className?: string } & SelectProps) {
  const { id, name, value, onValueChange, invalid, describedBy, "aria-label": label } = props
  return (
    <Select items={choices} name={name} value={value || null} onValueChange={(v) => v !== null && onValueChange(v)}>
      <SelectTrigger id={id} aria-label={label} aria-invalid={invalid || undefined} aria-describedby={describedBy} className={className}>
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start">
        <SelectGroup>
          {choices.map((c) => (
            <SelectItem key={c.value} value={c.value} className="min-h-11">
              {c.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
type SelectProps = {
  id?: string
  name?: string
  value: string
  onValueChange: (value: string) => void
  invalid?: boolean
  describedBy?: string
  "aria-label"?: string
}

type SelectFieldProps = { name: string; label: string; choices: Choice[]; initial?: string; error?: string }

export function SelectField({ name, label, choices, initial = "", error }: SelectFieldProps) {
  const id = React.useId()
  const [value, setValue] = React.useState(initial)
  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <ChoiceSelect
        id={id}
        name={name}
        choices={choices}
        value={value}
        onValueChange={setValue}
        invalid={!!error}
        describedBy={error && `${id}-error`}
        className="w-full text-base"
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

type ConfirmProps = {
  trigger: string
  title: string
  body: string
  confirm: string
  dismiss?: string
  destructive?: boolean
  pending: boolean
  onConfirm: () => void
}

export function Confirm({ trigger, title, body, confirm, dismiss = "Cancel", destructive, pending, onConfirm }: ConfirmProps) {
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
          <DialogClose render={<Button variant="outline" />}>{dismiss}</DialogClose>
          <DialogClose render={<Button variant={destructive ? "destructive" : "default"} />} onClick={onConfirm}>
            {confirm}
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
