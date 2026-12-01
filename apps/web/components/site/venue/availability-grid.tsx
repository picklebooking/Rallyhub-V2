"use client"
import type { AvailabilitySlot } from "@workspace/shared"
import { cn } from "@workspace/ui/lib/utils"
import { formatHour, type CellState } from "@/lib/booking/availability-grid"
import { cellKey, type SelectedCell } from "@/lib/booking/selection"
import { formatPrice } from "@/lib/booking/money"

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
  return `${formatHour(minute / 60)} – ${formatHour(minute / 60 + 1)}${minute >= 1440 ? " (next day)" : ""}`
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
    "flex min-h-12 w-full items-center justify-center rounded-xl text-xs font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:hover:brightness-95",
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
export { SlotButton, cellClass, stateWord, timeLabel }
