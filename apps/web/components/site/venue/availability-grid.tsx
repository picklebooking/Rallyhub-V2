"use client"

import { RiCheckLine } from "@remixicon/react"

import { cn } from "@workspace/ui/lib/utils"

import {
  buildRows,
  formatHour,
  hiddenPastCount,
  slotKey,
  toggleSlot,
  type CellState,
  type GridState,
} from "@/lib/booking/availability-grid"

type Court = { name: string; sub: string }

type AvailabilityGridProps = {
  courts: Court[]
  /** Header label for the day, e.g. "Today, Nov 7". */
  dayLabel: string
  nowHour: number
  openHour: number
  closeHour: number
  state: GridState
  getCellState: (court: number, hour: number) => CellState
  priceLabel: (hour: number) => string
  onChange: (next: GridState) => void
}

const CELL_BASE =
  "flex min-h-12 w-full items-center justify-center gap-1 rounded-xl text-xs font-bold outline-none transition-[filter] focus-visible:ring-3 focus-visible:ring-ring/50 enabled:hover:brightness-[0.96]"

function cellClass(state: CellState, selected: boolean): string {
  if (selected) return "bg-primary text-primary-foreground shadow-[0_6px_14px] shadow-primary/35"
  switch (state) {
    case "past":
      return "bg-surface-soft cursor-default"
    case "booked":
      return "bg-line-soft text-disabled-foreground cursor-not-allowed"
    case "closed":
      return "border border-dashed border-closed-border bg-card text-closed cursor-not-allowed"
    case "openplay":
      return "border border-coral-border bg-coral-soft text-coral-soft-foreground"
    case "available":
      return "border border-input bg-card text-foreground"
  }
}

function stateWord(state: CellState): string {
  return state === "openplay" ? "open play" : state
}

function AvailabilityGrid({
  courts,
  dayLabel,
  nowHour,
  openHour,
  closeHour,
  state,
  getCellState,
  priceLabel,
  onChange,
}: AvailabilityGridProps) {
  const isToday = state.day === 0
  const args = { openHour, closeHour, isToday, nowHour, showPast: state.showPast }
  const rows = buildRows(args)
  const hiddenPast = hiddenPastCount(args)
  const hasPast = isToday && (hiddenPast > 0 || state.showPast)
  const pastTotal = isToday ? Math.max(0, Math.min(nowHour, closeHour + 1) - openHour) : 0
  const cols = "grid grid-cols-[112px_repeat(6,minmax(0,1fr))]"

  return (
    <div className="border-border overflow-hidden rounded-[20px] border">
      <div className="max-h-[620px] overflow-auto">
        <div className="min-w-[860px]">
          <div className={cn(cols, "bg-ink-band text-ink-foreground sticky top-0 z-[2]")}>
            <span className="bg-ink-band sticky left-0 px-3 py-3.5 text-[13px] font-bold whitespace-nowrap">{dayLabel}</span>
            {courts.map((c) => (
              <span className="flex flex-col items-center gap-0.5 px-1.5 py-2.5" key={c.name}>
                <span className="text-sm font-bold">{c.name}</span>
                <span className="text-ink-foreground/70 text-[11px]">{c.sub}</span>
              </span>
            ))}
          </div>
          {hasPast ? (
            <button
              className="border-line-soft bg-surface-soft text-muted-foreground min-h-11 w-full border-b text-[13px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/50"
              onClick={() => onChange({ ...state, showPast: !state.showPast })}
              type="button"
            >
              {state.showPast ? "Hide earlier times" : `Show ${pastTotal} earlier hours (already passed)`}
            </button>
          ) : null}
          {rows.map((row) => {
            const isNow = row.tag === "Now"
            return (
              <div
                className={cn(
                  cols,
                  "border-line-soft border-b",
                  row.groupStart && "border-t-2 border-t-border",
                  isNow && "shadow-[inset_0_2px_0_var(--coral)]",
                )}
                key={row.hour}
              >
                <span
                  className={cn(
                    "border-line-soft sticky left-0 z-[1] flex flex-col justify-center gap-0.5 border-r px-4 py-2",
                    row.isPast ? "bg-surface-soft text-disabled-foreground" : "bg-card text-foreground",
                  )}
                >
                  <span className="text-[13px] font-bold">{row.label}</span>
                  {row.tag ? (
                    <span
                      className={cn(
                        "text-[11px] font-bold",
                        isNow ? "bg-coral text-hero-foreground self-start rounded-full px-2 py-0.5" : "text-primary",
                      )}
                    >
                      {row.tag}
                    </span>
                  ) : null}
                </span>
                {courts.map((court, c) => {
                  const cs = row.isPast ? "past" : getCellState(c, row.hour)
                  const key = slotKey(c, row.hour)
                  const selected = cs === "available" && state.selected.includes(key)
                  const aria = `${court.name} ${formatHour(row.hour)} ${selected ? "selected" : stateWord(cs)}`
                  const cls = cn(CELL_BASE, cellClass(cs, selected))
                  return (
                    <span className="p-1" key={court.name}>
                      {cs === "openplay" ? (
                        <a aria-label={aria} className={cls} href="#open-play">
                          Open Play
                        </a>
                      ) : (
                        <button
                          aria-label={aria}
                          aria-pressed={selected}
                          className={cls}
                          disabled={cs !== "available"}
                          onClick={() => onChange(toggleSlot(state, key))}
                          type="button"
                        >
                          {cs === "past"
                            ? ""
                            : cs === "booked"
                              ? "Booked"
                              : cs === "closed"
                                ? "Closed"
                                : selected
                                  ? (
                                      <>
                                        <RiCheckLine aria-hidden="true" className="size-3.5" />
                                        Selected
                                      </>
                                    )
                                  : priceLabel(row.hour)}
                        </button>
                      )}
                    </span>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export { AvailabilityGrid, cellClass, stateWord }
export type { AvailabilityGridProps, Court }
