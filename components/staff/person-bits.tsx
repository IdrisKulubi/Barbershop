import Image from "next/image"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import type { LoginStatus } from "@/lib/data/people"
import { initials } from "@/lib/format"

export function PersonAvatar({ name, photo, className }: { name: string; photo: string | null; className?: string }) {
  return (
    <Avatar className={className}>
      {photo ? (
        // next/image, not AvatarImage: that one would load the full-size photo.
        <Image src={photo} alt="" width={64} height={64} className="size-full rounded-full object-cover object-top" />
      ) : (
        <AvatarFallback>{initials(name)}</AvatarFallback>
      )}
    </Avatar>
  )
}

const labels: Record<LoginStatus, { text: string; variant: "secondary" | "outline" | "destructive" }> = {
  ready: { text: "Can log in", variant: "secondary" },
  waiting: { text: "Hasn't logged in yet", variant: "outline" },
  expired: { text: "Password expired", variant: "destructive" },
  none: { text: "No login", variant: "outline" },
  off: { text: "Switched off", variant: "destructive" },
}

export function LoginBadge({ status }: { status: LoginStatus }) {
  return <Badge variant={labels[status].variant}>{labels[status].text}</Badge>
}
