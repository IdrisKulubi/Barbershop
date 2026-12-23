"use client"

import * as React from "react"

type Result = { key: string; times?: string[]; failed?: boolean }

/** Free times for a service, person and day. `load` turns on once all three are chosen; `reload` asks again. */
export function useFreeTimes(query: { service: string; with: string; day: string }, load: boolean) {
  const [round, setRound] = React.useState(0)
  const [result, setResult] = React.useState<Result>({ key: "" })
  const search = new URLSearchParams(query).toString()
  const key = `${search}#${round}`

  React.useEffect(() => {
    if (!load) return
    const controller = new AbortController()
    fetch(`/api/times?${search}`, { signal: controller.signal, cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status))
        const { times } = (await r.json()) as { times: string[] }
        setResult({ key, times })
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, failed: true })
      })
    return () => controller.abort()
  }, [load, search, key])

  const current = result.key === key ? result : null
  return {
    times: current?.times,
    failed: !!current?.failed,
    reload: React.useCallback(() => setRound((r) => r + 1), []),
  }
}
