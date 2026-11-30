"use client"

import { useEffect, useRef, useState } from "react"
import type { VenuePulseResponse } from "@workspace/shared"

import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { formatPrice } from "@/lib/booking/money"
import { pulsePeriods, pulseSeries } from "@/lib/venue-admin/overview-view"

const HEIGHT = 196
const MARGIN = { left: 48, right: 14, top: 12, bottom: 26 }

function niceMax(value: number): number {
  if (value <= 0) return 1000
  const power = Math.pow(10, Math.floor(Math.log10(value)))
  const m = value / power
  const nice = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10
  return nice * power
}

function compact(value: number): string {
  return value >= 1000 ? `₱${value / 1000}K` : `₱${value}`
}

/**
 * Cumulative revenue this month against last month, one drawn line each. It is
 * kept to a single comparison so the shape of the month reads at a glance;
 * hover or the arrow keys read off any day.
 */
function PulseChart({ pulse }: { pulse: VenuePulseResponse }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(560)
  const [active, setActive] = useState<number | null>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(260, Math.floor(entry.contentRect.width)))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const points = pulseSeries(pulse)
  const n = points.length
  const periods = pulsePeriods(pulse)

  if (n < 3)
    return (
      <p className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        The trend appears after the third day of the month.
      </p>
    )

  const innerW = width - MARGIN.left - MARGIN.right
  const innerH = HEIGHT - MARGIN.top - MARGIN.bottom
  const last = points[n - 1]!
  const lastPrev = points.reduce<number>(
    (v, p) => (p.lastMonth === null ? v : p.lastMonth),
    0
  )
  const max = niceMax(Math.max(last.thisMonth, lastPrev) * 1.04)
  const x = (i: number) => MARGIN.left + (i / (n - 1)) * innerW
  const y = (v: number) => MARGIN.top + innerH - (v / max) * innerH
  const path = (get: (p: (typeof points)[number]) => number | null) => {
    let d = ""
    points.forEach((p, i) => {
      const v = get(p)
      if (v !== null)
        d += `${d ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`
    })
    return d
  }
  const thisPath = path((p) => p.thisMonth)
  const lastPath = path((p) => p.lastMonth)
  const baseline = MARGIN.top + innerH
  const area = `${thisPath}L${x(n - 1).toFixed(1)} ${baseline}L${x(0).toFixed(1)} ${baseline}Z`
  const ticks = [0, 0.5, 1].map((f) => max * f)
  const dayTicks = [1, 8, 15, 22, 29].filter((d) => d < n - 2).concat(n)
  const selected = active === null ? null : points[active]!
  const gradientId = `pulse-fill-${pulse.date}`

  function move(clientX: number) {
    const el = boxRef.current
    if (!el) return
    const left = el.getBoundingClientRect().left
    const i = Math.round(((clientX - left - MARGIN.left) / innerW) * (n - 1))
    setActive(Math.max(0, Math.min(n - 1, i)))
  }

  function key(event: React.KeyboardEvent) {
    const i = active ?? n - 1
    if (event.key === "ArrowLeft") setActive(Math.max(0, i - 1))
    else if (event.key === "ArrowRight") setActive(Math.min(n - 1, i + 1))
    else if (event.key === "Home") setActive(0)
    else if (event.key === "End") setActive(n - 1)
    else if (event.key === "Escape") setActive(null)
    else return
    event.preventDefault()
  }

  const money = (v: number) => formatPrice(v.toFixed(2))

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <i
            aria-hidden="true"
            className="h-0 w-5 rounded-full border-t-[3px] border-primary"
          />
          {periods.thisMonth}
        </span>
        <span className="flex items-center gap-2">
          <i
            aria-hidden="true"
            className="h-0 w-5 border-t-2 border-dashed border-faint-foreground"
          />
          {periods.lastMonth}
        </span>
        <span className="sm:ml-auto">Cumulative revenue</span>
      </div>
      <div
        aria-label={`Cumulative revenue. ${periods.thisMonth} so far ${money(last.thisMonth)}, ${periods.lastMonth} over the same days ${money(lastPrev)}. Use the arrow keys to read a day.`}
        className="relative touch-pan-y rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        onBlur={() => setActive(null)}
        onKeyDown={key}
        onPointerLeave={() => setActive(null)}
        onPointerMove={(event) => move(event.clientX)}
        ref={boxRef}
        role="group"
        style={{ height: HEIGHT }}
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="block overflow-visible"
          height={HEIGHT}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          width={width}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--primary)" stopOpacity="0.2" />
              <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line
                stroke="var(--line-soft)"
                x1={MARGIN.left}
                x2={width - MARGIN.right}
                y1={y(t)}
                y2={y(t)}
              />
              <text
                fill="var(--faint-foreground)"
                fontSize="11"
                textAnchor="end"
                x={MARGIN.left - 8}
                y={y(t) + 4}
              >
                {compact(t)}
              </text>
            </g>
          ))}
          {dayTicks.map((d) => (
            <text
              fill="var(--faint-foreground)"
              fontSize="11"
              key={d}
              textAnchor={d === n ? "end" : d === 1 ? "start" : "middle"}
              x={x(d - 1)}
              y={HEIGHT - 4}
            >
              {d === 1 || d === n
                ? `${periods.thisRange.split(" ")[0]} ${d}`
                : d}
            </text>
          ))}
          <path d={area} fill={`url(#${gradientId})`}>
            {reduced ? null : (
              <animate
                attributeName="opacity"
                begin="0.4s"
                dur="0.8s"
                fill="freeze"
                from="0"
                to="1"
              />
            )}
          </path>
          {lastPath ? (
            <path
              d={lastPath}
              fill="none"
              stroke="var(--faint-foreground)"
              strokeDasharray="5 5"
              strokeLinecap="round"
              strokeWidth="1.8"
            />
          ) : null}
          <path
            d={thisPath}
            fill="none"
            pathLength={1}
            stroke="var(--primary)"
            strokeDasharray={1}
            strokeDashoffset={reduced ? 0 : 1}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.6"
          >
            {reduced ? null : (
              <animate
                attributeName="stroke-dashoffset"
                calcMode="spline"
                dur="1s"
                fill="freeze"
                from="1"
                keySplines="0.22 1 0.36 1"
                keyTimes="0;1"
                to="0"
              />
            )}
          </path>
          <circle
            cx={x(n - 1)}
            cy={y(last.thisMonth)}
            fill="var(--primary)"
            opacity="0.2"
            r="9"
          />
          <circle
            cx={x(n - 1)}
            cy={y(last.thisMonth)}
            fill="var(--primary)"
            r="4.5"
            stroke="var(--card)"
            strokeWidth="2"
          />
          {selected && active !== null ? (
            <g>
              <line
                stroke="var(--faint-foreground)"
                strokeDasharray="3 3"
                x1={x(active)}
                x2={x(active)}
                y1={MARGIN.top}
                y2={baseline}
              />
              {selected.lastMonth !== null ? (
                <circle
                  cx={x(active)}
                  cy={y(selected.lastMonth)}
                  fill="var(--faint-foreground)"
                  r="4"
                  stroke="var(--card)"
                  strokeWidth="2"
                />
              ) : null}
              <circle
                cx={x(active)}
                cy={y(selected.thisMonth)}
                fill="var(--primary)"
                r="4.5"
                stroke="var(--card)"
                strokeWidth="2"
              />
            </g>
          ) : null}
        </svg>
        {selected && active !== null ? (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-40 rounded-xl bg-ink-band px-3 py-2 text-xs text-ink-foreground shadow-lg"
            style={{
              left: Math.max(0, Math.min(width - 160, x(active) - 80)),
            }}
          >
            <p className="mb-1 font-semibold">
              {periods.thisMonth.slice(0, 3)} {selected.day}
            </p>
            <p className="flex justify-between gap-4 tabular-nums">
              <span>{periods.thisMonth.slice(0, 3)}</span>
              <span>{money(selected.thisMonth)}</span>
            </p>
            {selected.lastMonth !== null ? (
              <p className="flex justify-between gap-4 tabular-nums">
                <span>{periods.lastMonth.slice(0, 3)}</span>
                <span>{money(selected.lastMonth)}</span>
              </p>
            ) : null}
          </div>
        ) : null}
        <p aria-live="polite" className="sr-only">
          {selected
            ? `Day ${selected.day}: ${money(selected.thisMonth)} this month${selected.lastMonth !== null ? `, ${money(selected.lastMonth)} last month` : ""}`
            : ""}
        </p>
      </div>
    </div>
  )
}

export { PulseChart }
