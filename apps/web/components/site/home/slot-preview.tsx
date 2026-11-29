"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { RiArrowRightLine } from "@remixicon/react"

import { cn } from "@workspace/ui/lib/utils"

import { SampleTag } from "./sample-tag"

const COURTS = [
  { name: "Court 1", kind: "Indoor" },
  { name: "Court 2", kind: "Indoor" },
  { name: "Court 3", kind: "Covered" },
  { name: "Court 4", kind: "Covered" },
]
const HOURS = [6, 7, 8, 17, 18, 19]
const DAY = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`
const price = (h: number) => (h >= 17 ? 400 : 300)
const booked = (day: number, court: number, hour: number) => (day * 7 + court * 3 + hour) % 5 === 0

/** Interactive preview of the booking grid with made-up availability. Nothing is sent anywhere. */
function SlotPreview() {
  const [day, setDay] = useState(0)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [openPlay, setOpenPlay] = useState(false)
  const days = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const d = new Date()
        d.setDate(d.getDate() + i)
        return d
      }),
    []
  )
  const total = [...picked].reduce((sum, k) => sum + price(Number(k.split("-")[1])), 0)
  const d = days[day]!

  function pickDay(i: number) {
    setDay(i)
    setPicked(new Set())
  }
  function toggle(key: string) {
    setPicked((prev) => {
      const next = new Set(prev)
      if (!next.delete(key)) next.add(key)
      return next
    })
  }

  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-20 md:px-8 md:pt-28">
      <div className="mb-9 flex flex-wrap items-end justify-between gap-6">
        <h2 className="max-w-[16ch] font-heading text-[clamp(30px,4.2vw,48px)] leading-[1.1] font-semibold tracking-[-0.02em] text-balance">
          Pick a slot. Done in two taps.
        </h2>
        <div className="grid gap-3">
          <SampleTag>Interactive preview</SampleTag>
          <p className="max-w-[44ch] text-muted-foreground">
            Choose a day, tap the hours you want, and turn on Open Play to share
            the spare spots.
          </p>
        </div>
      </div>
      <div className="grid gap-8 rounded-[32px] border border-border bg-card p-[clamp(20px,3vw,36px)] lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h3 className="font-heading text-lg font-semibold">
              {DAY[d.getDay()]}, {MONTH[d.getMonth()]} {d.getDate()}
            </h3>
            {day === 0 ? (
              <span className="rounded-full bg-ink px-3 py-0.5 text-xs font-semibold text-ink-foreground">
                Today
              </span>
            ) : null}
          </div>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Day">
            {days.map((dd, i) => (
              <button
                aria-pressed={i === day}
                className={cn(
                  "grid min-w-16 shrink-0 gap-0.5 rounded-2xl border border-border px-3 py-2.5 text-center outline-none transition-[transform,background-color] duration-300 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:hover:translate-y-0",
                  i === day && "border-ink bg-ink text-ink-foreground"
                )}
                key={i}
                onClick={() => pickDay(i)}
                type="button"
              >
                <small className="text-[11px] tracking-wide opacity-70">
                  {i === 0 ? "TODAY" : DAY[dd.getDay()]}
                </small>
                <b className="font-heading text-xl font-semibold">{dd.getDate()}</b>
              </button>
            ))}
          </div>
          <div className="mt-6 overflow-x-auto">
            <div className="grid min-w-[560px] grid-cols-[64px_repeat(4,1fr)] items-center gap-2">
              <span />
              {COURTS.map((c) => (
                <div className="text-center" key={c.name}>
                  <b className="block text-sm">{c.name}</b>
                  <small className="text-xs text-muted-foreground">{c.kind}</small>
                </div>
              ))}
              {HOURS.map((h) => (
                <div className="contents" key={h}>
                  <div className="text-sm">
                    <b className="block font-semibold">{hourLabel(h)}</b>
                    <small className="text-xs text-muted-foreground">₱{price(h)}</small>
                  </div>
                  {COURTS.map((c, ci) => {
                    const key = `${ci}-${h}`
                    const isBooked = booked(day, ci, h)
                    const on = picked.has(key)
                    return (
                      <button
                        aria-label={`${c.name} ${hourLabel(h)}${isBooked ? ", booked" : ""}`}
                        aria-pressed={on}
                        className={cn(
                          "h-11 rounded-xl border border-border text-xs font-medium outline-none transition-[transform,background-color,border-color] duration-300 focus-visible:ring-3 focus-visible:ring-ring/50",
                          isBooked
                            ? "cursor-not-allowed border-transparent bg-muted text-muted-foreground"
                            : "bg-background hover:scale-[1.06] hover:border-primary active:scale-95",
                          on && "border-primary bg-primary text-primary-foreground"
                        )}
                        disabled={isBooked}
                        key={key}
                        onClick={() => toggle(key)}
                        type="button"
                      >
                        {isBooked ? "Booked" : on ? "✓" : ""}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        <aside className="grid content-start gap-5 rounded-3xl bg-muted p-6 lg:self-start">
          <SampleTag>Sample venue</SampleTag>
          <h3 className="font-heading text-2xl font-semibold">Your booking</h3>
          <p aria-live="polite" className="min-h-[60px] text-sm text-muted-foreground" role="status">
            {picked.size === 0
              ? "No hours selected yet. Tap an open slot to start."
              : `${picked.size} hour${picked.size === 1 ? "" : "s"} selected`}
          </p>
          <button
            aria-checked={openPlay}
            className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            onClick={() => setOpenPlay((v) => !v)}
            role="switch"
            type="button"
          >
            <span>
              <b className="block text-sm">Open Play</b>
              <small className="text-xs text-muted-foreground">Let others fill spare spots</small>
            </span>
            <span className={cn("relative h-6 w-11 rounded-full bg-border transition-colors duration-300", openPlay && "bg-primary")}>
              <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-card shadow transition-transform duration-300", openPlay && "translate-x-5")} />
            </span>
          </button>
          <div className="flex items-baseline justify-between border-t border-dashed border-border pt-4">
            <span className="text-sm tracking-wide text-muted-foreground uppercase">Total</span>
            <b className="font-heading text-[32px] font-semibold tabular-nums">₱{total}</b>
          </div>
          <Link
            aria-disabled={picked.size === 0}
            className={cn(
              "group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground outline-none transition-opacity focus-visible:ring-3 focus-visible:ring-ring/50",
              picked.size === 0 && "pointer-events-none opacity-40"
            )}
            href="/venues"
            tabIndex={picked.size === 0 ? -1 : 0}
          >
            Continue
            <RiArrowRightLine className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </aside>
      </div>
    </section>
  )
}

export { SlotPreview }
