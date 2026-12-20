"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { shop } from "@/lib/content"
import { getOpenStatus } from "@/lib/hours"

// Ticks once a minute. Server snapshot is null: the page is static, so status is computed in the browser.
function subscribe(callback: () => void) {
  const id = window.setInterval(callback, 60_000)
  return () => window.clearInterval(id)
}
const getMinute = () => Math.floor(Date.now() / 60_000)
const getServerMinute = () => null

/** Live open status in the shop's timezone. `null` until hydrated (the page is static). */
export function useOpenStatus() {
  const minute = React.useSyncExternalStore(subscribe, getMinute, getServerMinute)
  return minute === null ? null : getOpenStatus(new Date(minute * 60_000), shop.hours, shop.timezone)
}

/** "Open now · until 9pm" / "Opens tomorrow at 8am". Live, in the shop's timezone. */
export function OpenStatus({ className }: { className?: string }) {
  const status = useOpenStatus()

  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          status?.open ? "bg-success" : "bg-muted-foreground"
        )}
      />
      {/* Reserve the width before hydration so nothing shifts. */}
      <span className={cn(status === null && "invisible")}>
        {status?.label ?? "Open now · until 10pm"}
      </span>
    </span>
  )
}
