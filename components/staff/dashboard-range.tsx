"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { cn } from "cn"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { Range } from "@/lib/stats"

const ranges: { id: Range; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
]

/** The range sits above everything it changes. The old numbers stay, dimmed, until the new ones arrive. */
export function DashboardRange({ range, title, children }: { range: Range; title: string; children: React.ReactNode }) {
  const router = useRouter()
  const [pending, start] = React.useTransition()
  const [chosen, setChosen] = React.useOptimistic(range)

  // Fresh numbers when they come back to the tab or unlock the phone.
  React.useEffect(() => {
    const onReturn = () => document.visibilityState === "visible" && router.refresh()
    document.addEventListener("visibilitychange", onReturn)
    return () => document.removeEventListener("visibilitychange", onReturn)
  }, [router])

  return (
    <section aria-labelledby="numbers-title" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="numbers-title" className="type-title">
          {title}
        </h2>
        <ToggleGroup
          aria-label="Show numbers for"
          variant="outline"
          value={[chosen]}
          onValueChange={([next]) => {
            if (!next || next === chosen) return
            start(() => {
              setChosen(next as Range)
              router.replace(`/admin?range=${next}`, { scroll: false })
            })
          }}
        >
          {ranges.map((r) => (
            <ToggleGroupItem key={r.id} value={r.id} className="px-4">
              {r.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div aria-busy={pending} className={cn("flex flex-col gap-4 transition-opacity", pending && "opacity-60")}>
        {children}
      </div>
    </section>
  )
}
