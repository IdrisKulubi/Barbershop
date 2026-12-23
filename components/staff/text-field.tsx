"use client"

import * as React from "react"

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type Props = Omit<React.ComponentProps<"input">, "id" | "value" | "defaultValue" | "onChange"> & {
  name: string
  label: string
  initial?: string
  hint?: string
  error?: string
}

/** Text input with its label, hint and error. Keeps what was typed when the server sends the form back. */
export function TextField({ label, initial = "", hint, error, ...props }: Props) {
  const id = React.useId()
  const [value, setValue] = React.useState(initial)
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="md:text-base"
        {...props}
      />
      {hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}
