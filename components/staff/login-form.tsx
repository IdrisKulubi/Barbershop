"use client"

import * as React from "react"

import { PasswordField } from "@/components/staff/password-field"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { login, type LoginState } from "@/lib/actions/account"

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = React.useActionState<LoginState, FormData>(login, {})

  return (
    <form action={action} className="flex flex-col gap-6">
      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
      {next && <input type="hidden" name="next" value={next} />}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="identifier">Phone number or username</FieldLabel>
          <Input
            // A new key makes React keep what was typed after a refused try.
            key={state.identifier}
            id="identifier"
            name="identifier"
            defaultValue={state.identifier}
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            maxLength={100}
            className="md:text-base"
          />
        </Field>
        <PasswordField name="password" label="Password" autoComplete="current-password" />
      </FieldGroup>
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending && <Spinner data-icon="inline-start" />}
        {pending ? "Logging in…" : "Log in"}
      </Button>
    </form>
  )
}
