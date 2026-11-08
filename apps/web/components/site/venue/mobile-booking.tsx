"use client"

import { useState } from "react"
import { RiCheckLine } from "@remixicon/react"

import { cn } from "@workspace/ui/lib/utils"

import {
  buildRows,
  formatHour,
  slotKey,
  toggleSlot,
  type CellState,
  type GridState,
} from "@/lib/booking/availability-grid"

import { cellClass, stateWord, type Court } from "./availability-grid"

type MobileBookingProps = {
  courts: Court[]
  nowHour: number
  openHour: number
  closeHour: number
  state: GridState
  getCellState: (court: number, hour: number) => CellState
  onChange: (next: GridState) => void
  onOpenOpenPlay: () => void
}

const FOCUS = "outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function labelFor(state: CellState, selected: boolean): string {
  if (selected) return "Selected"
  switch (state) {
    case "past":
      return "Passed"
    case "booked":
      return "Booked"
    case "closed":
      return "Closed"
    case "openplay":
      return "Open Play"
    case "available":
      return "Available"
  }
}

function pillBtn(on: boolean): string {
  return cn(
    "min-h-11 rounded-full px-3 text-[13px]",
    FOCUS,
    on ? "bg-ink-band text-ink-foreground font-bold" : "border-input bg-card text-foreground border font-semibold",
  )
}

function MobileBooking({
  courts,
  nowHour,
  openHour,
  closeHour,
  state,
  getCellState,
  onChange,
  onOpenOpenPlay,
}: MobileBookingProps) {
  const [view, setView] = useState<"court" | "grid">("court")
  const [court, setCourt] = useState(1)

  const isToday = state.day === 0
  const args = { openHour, closeHour, isToday, nowHour, showPast: state.showPast }
  const rows = buildRows(args)
  const pastTotal = isToday ? Math.max(0, Math.min(nowHour, closeHour + 1) - openHour) : 0
  const hasPast = isToday && pastTotal > 0
  const stateOf = (c: number, h: number, past: boolean): CellState => (past ? "past" : getCellState(c, h))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between px-4">
        <span className="text-muted-foreground text-[13px]">View</span>
        <div className="flex gap-1" role="group" aria-label="View">
          <button aria-pressed={view === "court"} className={pillBtn(view === "court")} onClick={() => setView("court")} type="button">
            By court
          </button>
          <button aria-pressed={view === "grid"} className={pillBtn(view === "grid")} onClick={() => setView("grid")} type="button">
            All courts
          </button>
        </div>
      </div>

      {view === "court" ? (
        <div className="flex flex-col gap-3.5">
          <div className="flex gap-2 overflow-x-auto px-4 pb-0.5" role="group" aria-label="Choose a court">
            {courts.map((c, i) => {
              const on = court === i
              const open = rows.filter((r) => stateOf(i, r.hour, r.isPast) === "available").length
              return (
                <button
                  aria-pressed={on}
                  className={cn(
                    "flex min-h-14 min-w-24 shrink-0 flex-col items-start justify-center gap-0.5 rounded-[14px] px-3.5",
                    FOCUS,
                    on ? "bg-ink-band text-ink-foreground" : "border-border bg-card text-foreground border",
                  )}
                  key={c.name}
                  onClick={() => setCourt(i)}
                  type="button"
                >
                  <span className="text-sm font-bold">{c.name}</span>
                  <span className={cn("text-[11px] font-semibold", on ? "text-hero-muted" : "text-success")}>{open} open</span>
                </button>
              )
            })}
          </div>
          <div className="grid grid-cols-2 gap-2 px-4">
            {hasPast ? (
              <button
                className={cn(
                  "border-input text-muted-foreground col-span-full min-h-11 rounded-xl border border-dashed text-[13px] font-semibold",
                  FOCUS,
                )}
                onClick={() => onChange({ ...state, showPast: !state.showPast })}
                type="button"
              >
                {state.showPast ? "Hide earlier times" : `Show ${pastTotal} earlier hours`}
              </button>
            ) : null}
            {rows.map((row) => {
              const cs = stateOf(court, row.hour, row.isPast)
              const key = slotKey(court, row.hour)
              const selected = cs === "available" && state.selected.includes(key)
              const head = row.tag ? row.tag.toUpperCase() : null
              const cls = cn(
                "flex min-h-16 w-full flex-col items-center justify-center gap-0.5 rounded-[14px]",
                FOCUS,
                selected
                  ? "bg-primary text-primary-foreground shadow-[0_6px_14px] shadow-primary/35"
                  : cs === "available"
                    ? "border-success/40 bg-card text-success border"
                    : cellClass(cs, false),
                cs === "openplay" && "cursor-pointer",
              )
              const inner = (
                <>
                  <span className="text-[15px] font-bold">{row.label}</span>
                  <span className="text-xs font-bold">{labelFor(cs, selected)}</span>
                </>
              )
              return (
                <div className="contents" key={row.hour}>
                  {head ? (
                    <span className="text-primary col-span-full pt-2 text-xs font-bold tracking-[0.5px]">{head}</span>
                  ) : null}
                  {cs === "openplay" ? (
                    <button aria-label={`${courts[court]?.name} ${formatHour(row.hour)} open play`} className={cls} onClick={onOpenOpenPlay} type="button">
                      {inner}
                    </button>
                  ) : (
                    <button
                      aria-label={`${courts[court]?.name} ${formatHour(row.hour)} ${selected ? "selected" : stateWord(cs)}`}
                      aria-pressed={selected}
                      className={cls}
                      disabled={cs !== "available"}
                      onClick={() => onChange(toggleSlot(state, key))}
                      type="button"
                    >
                      {inner}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="border-border bg-card mx-4 max-h-[560px] overflow-auto rounded-2xl border">
          <div className="min-w-[560px]">
            <div className="bg-surface-soft border-border sticky top-0 z-[2] grid grid-cols-[80px_repeat(6,minmax(0,1fr))] border-b">
              <span className="bg-surface-soft sticky left-0 p-2.5 text-xs font-bold">Time</span>
              {courts.map((c, i) => (
                <span aria-label={c.name} className="px-1 py-2.5 text-center text-xs font-bold" key={c.name}>
                  C{i + 1}
                </span>
              ))}
            </div>
            {hasPast ? (
              <button
                className={cn("bg-surface-soft text-muted-foreground border-line-soft min-h-11 w-full border-b text-[13px] font-semibold", FOCUS)}
                onClick={() => onChange({ ...state, showPast: !state.showPast })}
                type="button"
              >
                {state.showPast ? "Hide earlier times" : `Show ${pastTotal} earlier hours`}
              </button>
            ) : null}
            {rows.map((row) => (
              <div className="border-line-soft grid grid-cols-[80px_repeat(6,minmax(0,1fr))] border-b" key={row.hour}>
                <span className="bg-card border-line-soft sticky left-0 flex items-center border-r px-2.5 py-2 text-xs font-bold">
                  {formatHour(row.hour).replace(" ", "")}
                </span>
                {courts.map((c, i) => {
                  const cs = stateOf(i, row.hour, row.isPast)
                  const key = slotKey(i, row.hour)
                  const selected = cs === "available" && state.selected.includes(key)
                  const cls = cn(
                    "flex min-h-11 w-full items-center justify-center rounded-[10px] text-[11px] font-bold",
                    FOCUS,
                    selected
                      ? "bg-primary text-primary-foreground shadow-[0_6px_14px] shadow-primary/35"
                      : cs === "available"
                        ? "border-success/40 bg-card border"
                        : cellClass(cs, false),
                  )
                  const aria = `${c.name} ${formatHour(row.hour)} ${selected ? "selected" : stateWord(cs)}`
                  return (
                    <span className="p-1" key={c.name}>
                      {cs === "openplay" ? (
                        <button aria-label={aria} className={cls} onClick={onOpenOpenPlay} type="button">
                          OP
                        </button>
                      ) : (
                        <button
                          aria-label={aria}
                          aria-pressed={selected}
                          className={cls}
                          disabled={cs !== "available"}
                          onClick={() => onChange(toggleSlot(state, key))}
                          type="button"
                        >
                          {selected ? <RiCheckLine aria-hidden="true" className="size-4" /> : cs === "booked" ? "—" : cs === "closed" ? "×" : null}
                        </button>
                      )}
                    </span>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-foreground/80 flex flex-wrap gap-3 px-4 text-xs">
        {[
          ["Available", "border-success bg-card"],
          ["Selected", "border-primary bg-primary"],
          ["Booked", "border-input bg-line-soft"],
          ["Open Play", "border-coral bg-coral-soft"],
          ["Closed", "border-closed bg-card"],
        ].map(([label, sw]) => (
          <span className="flex items-center gap-1.5" key={label}>
            <span aria-hidden="true" className={cn("size-3 rounded border", sw)} />
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}

export { MobileBooking }
