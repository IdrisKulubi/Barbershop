"use client"

import * as React from "react"

import { PasswordField } from "@/components/staff/password-field"
import { Button } from "@/components/ui/button"
import { FieldGroup } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { updatePassword, type PasswordState } from "@/lib/actions/account"
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/credentials"

export function PasswordForm({ username, askCurrent, submitLabel }: { username: string; askCurrent: boolean; submitLabel: string }) {
  const [state, action, pending] = React.useActionState<PasswordState, FormData>(updatePassword, {})

  return (
    <form action={action} className="flex flex-col gap-6">
      {/* Lets password managers save the new password under the right name. */}
      <input type="text" name="username" value={username} readOnly hidden autoComplete="username" />
      <FieldGroup>
        {askCurrent && (
          <PasswordField name="current" label="Current password" autoComplete="current-password" error={state.errors?.current} />
        )}
        <PasswordField
          name="next"
          label="New password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN_LENGTH} characters, with letters and numbers.`}
          error={state.errors?.next}
        />
        <PasswordField name="confirm" label="New password again" autoComplete="new-password" error={state.errors?.confirm} />
      </FieldGroup>
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending && <Spinner data-icon="inline-start" />}
        {pending ? "Saving…" : submitLabel}
      </Button>
    </form>
  )
}
