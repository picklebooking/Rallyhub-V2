"use client"

import { useEffect, useRef, useState } from "react"
import { motion, useReducedMotion } from "framer-motion"
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "@workspace/ui/components/button"
import { Calendar } from "@workspace/ui/components/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"

import type { RailDay } from "@/lib/booking/dates"

/** Days shown per rail page. */
const WEEK = 7

type DateRailProps = {
  days: RailDay[]
  openCounts: (number | undefined)[]
  /** Index of the picked day on the rail, or -1 when it was picked off the rail. */
  value: number
  onPick: (day: number) => void
  /** Selected date, "YYYY-MM-DD". Drives the calendar even when it is off the rail. */
  selectedIso: string
  /** Earliest pickable date in the venue zone, "YYYY-MM-DD". */
  todayIso: string
  /** Last date the venue takes bookings for, "YYYY-MM-DD". */
  lastBookableIso: string
  /** Picked date as shown to the player, e.g. "Tue, Dec 8, 2026". */
  pickedLabel: string
  onPickDate: (iso: string) => void
}

const SPRING = { type: "spring", stiffness: 420, damping: 30 } as const

/** Short date for a "YYYY-MM-DD" string, read in UTC so no zone shifts it. */
function shortDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00Z`))
}

/**
 * Week-style date picker: page through the bookable rail with the arrows, or
 * open the calendar for any date. The open-slot count shows for the day whose
 * availability is loaded.
 */
function DateRail({
  days,
  openCounts,
  value,
  onPick,
  selectedIso,
  todayIso,
  lastBookableIso,
  pickedLabel,
  onPickDate,
}: DateRailProps): React.JSX.Element {
  const reduce = useReducedMotion()
  const pages = Math.max(1, Math.ceil(days.length / WEEK))
  const [page, setPage] = useState(() =>
    value >= 0 ? Math.floor(value / WEEK) : 0
  )
  // Follow the picked day when it moves to another week (calendar pick).
  const [seenValue, setSeenValue] = useState(value)
  if (value !== seenValue) {
    setSeenValue(value)
    if (value >= 0) setPage(Math.floor(value / WEEK))
  }
  const stripRef = useRef<HTMLDivElement>(null)
  // Phones swipe the whole rail, so keep the picked day in sight without moving the page.
  useEffect(() => {
    const strip = stripRef.current
    const picked = strip?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!strip || !picked || strip.scrollWidth <= strip.clientWidth) return
    strip.scrollTo({
      left: picked.offsetLeft - (strip.clientWidth - picked.offsetWidth) / 2,
      behavior: reduce ? "auto" : "smooth",
    })
  }, [value, reduce])

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-x-3 sm:flex-row sm:items-baseline">
          <h2 className="font-heading text-[17px] font-semibold">
            Choose a date
          </h2>
          <span aria-live="polite" className="text-sm text-muted-foreground">
            {pickedLabel}
          </span>
        </div>
        <CalendarJump
          lastBookableIso={lastBookableIso}
          onPickDate={onPickDate}
          selectedIso={selectedIso}
          todayIso={todayIso}
        />
      </div>
      <div className="flex items-center gap-2">
        <Button
          aria-label="Earlier dates"
          className="hidden size-11 rounded-full sm:inline-flex"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          size="icon"
          variant="outline"
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <div
          aria-label="Choose a date"
          className="relative -mx-4 -my-2 flex min-w-0 flex-1 snap-x scroll-px-4 gap-1.5 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:mx-0 sm:gap-2 sm:px-0.5"
          ref={stripRef}
          role="group"
        >
          {days.map((d, i) => {
            const on = d.index === value
            const open = openCounts[d.index]
            return (
              <motion.button
                animate={
                  on && !reduce ? { y: -3, scale: 1.04 } : { y: 0, scale: 1 }
                }
                aria-label={`${d.longLabel}${open === undefined ? "" : `, ${open} open`}`}
                aria-pressed={on}
                className={cn(
                  "rh-rise relative flex min-h-[76px] min-w-[58px] flex-1 shrink-0 snap-start flex-col items-center justify-center gap-0.5 rounded-[18px] border transition-colors duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-foreground hover:bg-muted",
                  Math.floor(i / WEEK) !== page && "sm:hidden"
                )}
                initial={false}
                key={d.iso}
                onClick={() => onPick(d.index)}
                style={
                  {
                    "--rise-delay": `${(i % WEEK) * 40}ms`,
                  } as React.CSSProperties
                }
                transition={reduce ? { duration: 0 } : SPRING}
                type="button"
              >
                <span className="text-[11px] font-medium tracking-[0.06em] uppercase opacity-75">
                  {d.dow}
                </span>
                <span className="font-heading text-xl font-medium">
                  {d.num}
                </span>
                {open === undefined ? null : (
                  <span
                    className={cn(
                      "text-[11px] font-medium",
                      on
                        ? "text-primary-foreground"
                        : open < 7
                          ? "text-blue-soft-foreground"
                          : "text-success"
                    )}
                  >
                    {open} open
                  </span>
                )}
              </motion.button>
            )
          })}
        </div>
        <Button
          aria-label="Later dates"
          className="hidden size-11 rounded-full sm:inline-flex"
          disabled={page >= pages - 1}
          onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
          size="icon"
          variant="outline"
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}

const parseIso = (iso: string): Date => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y!, m! - 1, d!)
}
const toIso = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

/** Month/date picker. Past dates are disabled; dates beyond the booking window stay pickable so the step can explain the limit. */
function CalendarJump({
  selectedIso,
  todayIso,
  lastBookableIso,
  onPickDate,
}: {
  selectedIso: string
  todayIso: string
  lastBookableIso: string
  onPickDate: (iso: string) => void
}): React.JSX.Element {
  const [open, setOpen] = useState(false)
  const today = parseIso(todayIso)
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <Button
          aria-label="Open calendar to pick any date"
          className="min-h-11 gap-2 rounded-full px-4"
          variant="outline"
        >
          <CalendarIcon aria-hidden="true" />
          Calendar
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0">
        <Calendar
          captionLayout="dropdown"
          defaultMonth={parseIso(selectedIso)}
          disabled={{ before: today }}
          endMonth={new Date(today.getFullYear() + 2, 11)}
          mode="single"
          onSelect={(date) => {
            if (!date) return
            onPickDate(toIso(date))
            setOpen(false)
          }}
          selected={parseIso(selectedIso)}
          startMonth={new Date(today.getFullYear(), today.getMonth())}
        />
        <p className="border-t border-border px-4 py-3 text-center text-xs text-muted-foreground">
          Bookable until {shortDate(lastBookableIso)}
        </p>
      </PopoverContent>
    </Popover>
  )
}

export { DateRail, shortDate }
