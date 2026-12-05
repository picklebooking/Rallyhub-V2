"use client"

import { useState } from "react"
import { CalendarIcon } from "lucide-react"
import { Calendar } from "@workspace/ui/components/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"

import type { RailDay } from "@/lib/booking/dates"

type DateRailProps = {
  days: RailDay[]
  openCounts: (number | undefined)[]
  value: number
  onPick: (day: number) => void
  /** Selected date, "YYYY-MM-DD". Drives the calendar even when it is off the rail. */
  selectedIso: string
  /** Earliest pickable date in the venue zone, "YYYY-MM-DD". */
  todayIso: string
  onPickDate: (iso: string) => void
  variant?: "desktop" | "phone"
}

/** Fewer than 7 open cells reads as busy (ball), otherwise healthy (success). */
function DateRail({
  days,
  openCounts,
  value,
  onPick,
  selectedIso,
  todayIso,
  onPickDate,
  variant = "desktop",
}: DateRailProps) {
  const phone = variant === "phone"
  return (
    <div
      aria-label="Choose a date"
      className={cn("flex gap-2 overflow-x-auto pb-1", phone && "px-4 pb-0.5")}
      role="group"
    >
      <CalendarJump
        onPickDate={onPickDate}
        phone={phone}
        selectedIso={selectedIso}
        todayIso={todayIso}
      />
      {days.map((d) => {
        const on = d.index === value
        const open = openCounts[d.index]
        return (
          <button
            aria-pressed={on}
            className={cn(
              "relative flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              phone ? "min-h-[70px] w-[58px]" : "min-h-[84px] w-[76px]",
              on
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-foreground hover:bg-muted"
            )}
            key={d.iso}
            onClick={() => onPick(d.index)}
            type="button"
          >
            <span
              className={cn("font-bold", phone ? "text-[11px]" : "text-xs")}
            >
              {d.dow}
            </span>
            <span
              className={cn(
                "font-extrabold",
                phone ? "text-lg" : "font-heading text-[22px]"
              )}
            >
              {d.num}
            </span>
            {open === undefined ? null : phone ? (
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full",
                  open < 7 ? "bg-ball" : "bg-success"
                )}
              />
            ) : (
              <span
                className={cn(
                  "text-[11px] font-bold",
                  on
                    ? "text-hero-muted dark:text-primary-foreground"
                    : open < 7
                      ? "text-blue-soft-foreground"
                      : "text-success"
                )}
              >
                {open} open
              </span>
            )}
            {phone && open !== undefined ? (
              <span className="sr-only">{open} open</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

const parseIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y!, m! - 1, d!)
}
const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

/** Month/date picker. Past dates are disabled; dates beyond the booking window stay pickable so the page can explain the limit. */
function CalendarJump({
  selectedIso,
  todayIso,
  onPickDate,
  phone,
}: {
  selectedIso: string
  todayIso: string
  onPickDate: (iso: string) => void
  phone: boolean
}) {
  const [open, setOpen] = useState(false)
  const today = parseIso(todayIso)
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger asChild>
        <button
          aria-label="Open calendar to pick a date"
          className={cn(
            "flex shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border border-border bg-card text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
            phone ? "min-h-[70px] w-[58px]" : "min-h-[84px] w-[76px]"
          )}
          type="button"
        >
          <CalendarIcon aria-hidden="true" className="size-5" />
          <span className={cn("font-bold", phone ? "text-[11px]" : "text-xs")}>
            Calendar
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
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
      </PopoverContent>
    </Popover>
  )
}

export { DateRail }
