import Link from "next/link"
import { ArrowLeftIcon } from "lucide-react"

import { PendingIcon } from "@/components/staff/pending-icon"
import { Button } from "@/components/ui/button"

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button variant="ghost" nativeButton={false} render={<Link href={href} />} className="-ml-4 self-start">
      <PendingIcon>
        <ArrowLeftIcon data-icon="inline-start" />
      </PendingIcon>
      {children}
    </Button>
  )
}
