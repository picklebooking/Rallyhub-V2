"use client"

import { cn } from "@workspace/ui/lib/utils"

import type { RailDay } from "@/lib/booking/dates"

type DateRailProps = {
  days: RailDay[]
  openCounts: (number | undefined)[]
  value: number
  onPick: (day: number) => void
  variant?: "desktop" | "phone"
}

/** Fewer than 7 open cells reads as busy (ball), otherwise healthy (success). */
function DateRail({
  days,
  openCounts,
  value,
  onPick,
  variant = "desktop",
}: DateRailProps) {
  const phone = variant === "phone"
  return (
    <div
      aria-label="Choose a date"
      className={cn("flex gap-2 overflow-x-auto pb-1", phone && "px-4 pb-0.5")}
      role="group"
    >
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
              className={cn("font-semibold", phone ? "text-[11px]" : "text-xs")}
            >
              {d.dow}
            </span>
            <span
              className={cn(
                "font-semibold",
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
                  "text-[11px] font-semibold",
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

export { DateRail }
