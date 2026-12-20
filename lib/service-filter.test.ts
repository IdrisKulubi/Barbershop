import { afterEach, describe, expect, it, vi } from "vitest"

import { getServiceFilter, setServiceFilter, subscribeServiceFilter } from "@/lib/service-filter"

afterEach(() => setServiceFilter("all"))

describe("service filter", () => {
  it("starts at all", () => {
    expect(getServiceFilter()).toBe("all")
  })

  it("notifies subscribers on change, and not on a repeat value", () => {
    const listener = vi.fn()
    const unsubscribe = subscribeServiceFilter(listener)
    setServiceFilter("beard")
    setServiceFilter("beard")
    expect(getServiceFilter()).toBe("beard")
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
    setServiceFilter("cuts")
    expect(listener).toHaveBeenCalledTimes(1)
  })
})
