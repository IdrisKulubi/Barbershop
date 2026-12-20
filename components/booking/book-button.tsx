import { CalendarIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

type BookButtonProps = Omit<React.ComponentProps<typeof Button>, "render" | "nativeButton"> & {
  /** Preselect a service when the booking drawer exists (Phase 11). */
  serviceId?: string
  label?: string
  icon?: boolean
}

/**
 * Every "Book" action in the site goes through this component.
 * Phase 3–10: jumps to the services list. Phase 11: opens the booking drawer (only this file changes).
 */
export function BookButton({ serviceId, label = "Book a chair", icon = true, ...props }: BookButtonProps) {
  return (
    <Button
      nativeButton={false}
      render={<a href="#services" data-service={serviceId} />}
      {...props}
    >
      {icon && <CalendarIcon data-icon="inline-start" />}
      {label}
    </Button>
  )
}
