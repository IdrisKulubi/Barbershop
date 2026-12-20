import type { ServiceCategory } from "@/lib/content"

/**
 * The Services filter, shared across sections: a category tile sets it, the Services section (Phase 6) reads it
 * with useSyncExternalStore(subscribeServiceFilter, getServiceFilter, () => "all").
 */
export type ServiceFilter = ServiceCategory | "all"

let current: ServiceFilter = "all"
const listeners = new Set<() => void>()

export function getServiceFilter(): ServiceFilter {
  return current
}

export function setServiceFilter(next: ServiceFilter) {
  if (next === current) return
  current = next
  listeners.forEach((l) => l())
}

export function subscribeServiceFilter(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
