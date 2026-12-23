"use client"

import * as React from "react"
import { CheckIcon, CopyIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { TEMPORARY_PASSWORD_HOURS } from "@/lib/auth/credentials"
import type { NewLogin } from "@/lib/auth/people"

/** The only time a temporary password is ever visible. */
export function NewLoginCard({ login, children }: { login: NewLogin; children?: React.ReactNode }) {
  const [copied, setCopied] = React.useState<"yes" | "failed">()
  const heading = React.useRef<HTMLHeadingElement>(null)
  React.useEffect(() => heading.current?.focus(), [])

  async function copy() {
    const message = [
      `Your Alpha King login: ${window.location.origin}/login`,
      `Username: ${login.username}`,
      `Temporary password: ${login.password}`,
      `It works for ${TEMPORARY_PASSWORD_HOURS} hours. You'll choose your own password when you log in.`,
    ].join("\n")
    try {
      await navigator.clipboard.writeText(message)
      setCopied("yes")
    } catch {
      setCopied("failed")
    }
  }

  return (
    <div className="flex flex-col gap-6 rounded-4xl border bg-card p-6">
      <div className="flex flex-col gap-2">
        <h2 ref={heading} tabIndex={-1} className="type-title outline-none">
          {login.name}&apos;s login is ready
        </h2>
        <p className="type-body text-muted-foreground">
          Send it to them now. For safety, this password won&apos;t be shown again.
        </p>
      </div>
      <dl className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <dt className="type-caption text-muted-foreground">Username</dt>
          <dd className="type-body select-all">{login.username}</dd>
        </div>
        <div className="flex flex-col gap-1">
          <dt className="type-caption text-muted-foreground">Temporary password</dt>
          <dd className="font-mono text-xl select-all">{login.password}</dd>
        </div>
      </dl>
      <p className="type-caption text-muted-foreground">
        It works for {TEMPORARY_PASSWORD_HOURS} hours, then you&apos;d need to reset it. They choose their own when they log in.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button type="button" size="lg" onClick={copy}>
          {copied === "yes" ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
          {copied === "yes" ? "Copied" : "Copy login"}
        </Button>
        {children}
      </div>
      <p role="status" className="type-caption text-muted-foreground empty:hidden">
        {copied === "failed" && "Couldn't copy here. Press and hold the password to copy it."}
      </p>
    </div>
  )
}
