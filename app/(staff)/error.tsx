"use client"

import { Button } from "@/components/ui/button"

/** Shown when a staff page can't load, usually because the database can't be reached. */
export default function StaffError() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto flex min-h-svh w-full max-w-lg flex-col items-start justify-center gap-6 px-5">
      <div className="flex flex-col gap-3">
        <h1 className="type-headline">This page didn&apos;t load</h1>
        <p className="type-body text-muted-foreground">Nothing is lost. Check your connection and try again.</p>
      </div>
      <Button size="lg" onClick={() => window.location.reload()}>
        Try again
      </Button>
    </main>
  )
}
