"use client"
import type { AvailabilitySlot, CourtAvailability } from "@workspace/shared"
import { cn } from "@workspace/ui/lib/utils"
import { formatHour, type CellState } from "@/lib/booking/availability-grid"
import { cellKey, type SelectedCell } from "@/lib/booking/selection"
import { formatPrice } from "@/lib/booking/money"

type AvailabilityGridProps = {
  courts: CourtAvailability[]
  dayLabel: string
  selected: SelectedCell[]
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
}
function cellClass(state: CellState, selected: boolean): string {
  if (selected) return "bg-primary text-primary-foreground"
  switch (state) {
    case "past":
      return "bg-surface-soft text-muted-foreground"
    case "booked":
      return "bg-line-soft text-disabled-foreground"
    case "held":
      return "bg-secondary text-secondary-foreground"
    case "closed":
      return "border border-dashed border-closed-border bg-card text-closed"
    case "openplay":
      return "border border-border bg-blue-soft text-blue-soft-foreground"
    case "available":
      return "border border-input bg-card text-foreground"
  }
}
function stateWord(state: CellState): string {
  return state === "openplay"
    ? "Open Play"
    : state === "held"
      ? "Held"
      : state[0]!.toUpperCase() + state.slice(1)
}
function timeLabel(minute: number): string {
  return `${formatHour(minute / 60)} – ${formatHour(minute / 60 + 1)}${minute >= 1440 ? " (+1 day)" : ""}`
}
function SlotButton({
  slot,
  courtId,
  courtName,
  selected,
  onToggle,
  bookingReady,
}: {
  slot: AvailabilitySlot
  courtId: string
  courtName: string
  selected: SelectedCell[]
  onToggle: (cell: SelectedCell) => void
  bookingReady: boolean
}) {
  const cell = { courtId, start: slot.start }
  const isSelected =
    selected.some((c) => cellKey(c) === cellKey(cell)) &&
    slot.state === "available"
  const label = `${courtName}, ${timeLabel(slot.startMinute)}, ${isSelected ? "selected" : stateWord(slot.state)}`
  const className = cn(
    "flex min-h-12 w-full items-center justify-center rounded-xl text-xs font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:hover:brightness-95",
    cellClass(slot.state, isSelected)
  )
  if (slot.state === "openplay")
    return (
      <a aria-label={label} className={className} href="#open-play">
        Open Play
      </a>
    )
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={isSelected}
      className={className}
      disabled={!bookingReady || slot.state !== "available"}
      onClick={() => onToggle(cell)}
    >
      {isSelected
        ? "Selected"
        : slot.state === "available"
          ? slot.price === null
            ? "Available"
            : formatPrice(slot.price)
          : stateWord(slot.state)}
    </button>
  )
}
function AvailabilityGrid({
  courts,
  dayLabel,
  selected,
  onToggle,
  bookingReady,
}: AvailabilityGridProps) {
  const minutes = [
    ...new Set(courts.flatMap((c) => c.slots.map((s) => s.startMinute))),
  ].sort((a, b) => a - b)
  if (!courts.length || !minutes.length)
    return (
      <p className="py-6 text-muted-foreground">
        No court times are available for this date.
      </p>
    )
  const columns = {
    gridTemplateColumns: `140px repeat(${courts.length}, minmax(108px, 1fr))`,
  }
  return (
    <div className="overflow-hidden rounded-[20px] border border-border">
      <div className="max-h-[620px] overflow-auto">
        <div style={{ minWidth: 140 + courts.length * 108 }}>
          <div
            className="sticky top-0 z-10 grid bg-ink-band text-hero-foreground"
            style={columns}
          >
            <span className="sticky left-0 bg-ink-band px-3 py-4 text-[13px] font-semibold">
              {dayLabel}
            </span>
            {courts.map((c) => (
              <span
                className="flex items-center justify-center px-2 py-4 text-center text-sm font-semibold"
                key={c.courtId}
              >
                {c.name}
              </span>
            ))}
          </div>
          {minutes.map((minute) => (
            <div
              className="grid border-b border-line-soft last:border-b-0"
              key={minute}
              style={columns}
            >
              <span className="sticky left-0 z-[1] flex items-center border-r border-line-soft bg-card px-3 py-2 text-[13px] font-semibold">
                {timeLabel(minute)}
              </span>
              {courts.map((c) => {
                const slot = c.slots.find((s) => s.startMinute === minute)
                return (
                  <span className="p-1" key={c.courtId}>
                    {slot ? (
                      <SlotButton
                        bookingReady={bookingReady}
                        courtId={c.courtId}
                        courtName={c.name}
                        onToggle={onToggle}
                        selected={selected}
                        slot={slot}
                      />
                    ) : (
                      <span className="flex min-h-12 items-center justify-center text-xs text-muted-foreground">
                        Closed
                      </span>
                    )}
                  </span>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
export { AvailabilityGrid, SlotButton, cellClass, stateWord, timeLabel }
export type { AvailabilityGridProps }
