"use client"

import * as React from "react"
import { cn } from "cn"

import { axisTicks, type Bar } from "@/lib/stats"

// One measure (bookings), so one colour everywhere and no legends. Every value can also be read without hovering:
// next to the bar, or in the table under the chart.

type Column = Bar & {
  /** Short, for under the axis. */
  tick: string
  /** In full, for the readout and the table. */
  name: string
}

const bookings = (n: number) => `${n} ${n === 1 ? "booking" : "bookings"}`

/** Bookings over time. Point, tap or use the arrow keys to read a column; until then it names the busiest one. */
export function ColumnChart({ title, columns, unit }: { title: string; columns: Column[]; unit: string }) {
  const [active, setActive] = React.useState<number | null>(null)
  const titleId = React.useId()
  const max = Math.max(...columns.map((c) => c.value))
  const ticks = axisTicks(max)
  const top = ticks.at(-1)!
  // Dates like "23 Dec" need more room than "Wed" or "8am".
  const every = columns.length > 14 ? 10 : Math.ceil(columns.length / 7)
  const read = active === null ? null : columns[active]
  const busiest = columns.filter((c) => c.value === max)

  const point = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const i = Math.floor(((e.clientX - box.left) / box.width) * columns.length)
    setActive(Math.min(columns.length - 1, Math.max(0, i)))
  }
  const onKeyDown = (e: React.KeyboardEvent) => {
    const last = columns.length - 1
    const from = active ?? last
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: last }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setActive(Math.min(last, Math.max(0, to)))
  }

  return (
    <figure aria-labelledby={titleId} className="flex min-w-0 flex-col gap-4 rounded-4xl border bg-card p-5">
      <figcaption className="flex flex-col gap-1">
        <h3 id={titleId} className="type-body font-semibold">
          {title}
        </h3>
        <p className="type-caption text-muted-foreground" aria-live="polite">
          {read ? (
            <>
              <strong className="font-semibold text-foreground">{bookings(read.value)}</strong> · {read.name}
            </>
          ) : busiest.length === 1 ? (
            `Busiest: ${busiest[0].name}, ${bookings(max)}`
          ) : (
            `Up to ${bookings(max)} per ${unit}`
          )}
        </p>
      </figcaption>

      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
        <div className="relative w-6" aria-hidden>
          {ticks.map((t) => (
            <span
              key={t}
              className="type-caption absolute right-0 translate-y-1/2 leading-none text-muted-foreground tabular-nums"
              style={{ bottom: `${(t / top) * 100}%` }}
            >
              {t}
            </span>
          ))}
        </div>
        <div
          role="group"
          tabIndex={0}
          aria-label={`${title}. Use the left and right arrow keys to read each ${unit}.`}
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
          className="relative flex h-44 touch-pan-y items-end rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        >
          {ticks.map((t) => (
            <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-border" style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          {columns.map((c, i) => (
            <span key={c.label} aria-hidden className="relative flex h-full min-w-0 flex-1 items-end justify-center px-px">
              <span
                className={cn(
                  "w-full max-w-6 rounded-t-sm bg-chart-1 transition-opacity duration-100",
                  active !== null && active !== i && "opacity-40"
                )}
                style={{ height: `${(c.value / top) * 100}%` }}
              />
            </span>
          ))}
        </div>
        <div className="col-start-2 flex" aria-hidden>
          {columns.map((c, i) => (
            <span key={c.label} className="relative h-5 min-w-0 flex-1">
              {(columns.length - 1 - i) % every === 0 && (
                <span className="type-caption absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-muted-foreground">{c.tick}</span>
              )}
            </span>
          ))}
        </div>
      </div>

      <details className="group/table">
        <summary className="type-caption flex min-h-11 w-fit cursor-pointer items-center rounded-lg text-muted-foreground underline underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30">
          <span className="group-open/table:hidden">Show the numbers</span>
          <span className="hidden group-open/table:inline">Hide the numbers</span>
        </summary>
        <table className="type-caption w-full">
          <caption className="sr-only">{title}</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">{unit}</th>
              <th scope="col">Bookings</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((c) => (
              <tr key={c.label} className="border-t">
                <th scope="row" className="py-2 text-left font-normal text-muted-foreground">
                  {c.name}
                </th>
                <td className="py-2 text-right tabular-nums">{c.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}

/** Compares names. Every bar has its number beside it. */
export function BarList({ title, bars }: { title: string; bars: Bar[] }) {
  const titleId = React.useId()
  const max = Math.max(...bars.map((b) => b.value))
  return (
    <figure aria-labelledby={titleId} className="flex min-w-0 flex-col gap-4 rounded-4xl border bg-card p-5">
      <figcaption>
        <h3 id={titleId} className="type-body font-semibold">
          {title}
        </h3>
      </figcaption>
      <ul className="flex flex-col gap-4">
        {bars.map((b) => (
          <li key={b.label} className="flex flex-col gap-1.5">
            <span className="type-caption flex justify-between gap-4">
              <span className="min-w-0 wrap-break-word">{b.label}</span>
              <span className="font-semibold tabular-nums">{b.value}</span>
            </span>
            <span aria-hidden className="h-2 rounded-r-sm bg-chart-1" style={{ width: `${(b.value / max) * 100}%` }} />
          </li>
        ))}
      </ul>
    </figure>
  )
}
