import Link from "next/link"

import { Button } from "@/components/ui/button"

/** 403: signed in, but this page belongs to another role. */
export default function Forbidden() {
  return (
    <main id="main" tabIndex={-1} className="flex min-h-svh items-center">
      <div className="page-container flex flex-col items-start gap-6 py-20">
        <h1 className="type-headline">This page isn&apos;t for your account.</h1>
        <p className="type-body-lg max-w-xl text-muted-foreground">If you think it should be, ask the admin.</p>
        {/* /login sends anyone signed in to their own dashboard. */}
        <Button size="lg" nativeButton={false} render={<Link href="/login" />}>
          Go to your dashboard
        </Button>
      </div>
    </main>
  )
}
