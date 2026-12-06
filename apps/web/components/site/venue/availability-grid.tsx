import { cn } from "@workspace/ui/lib/utils"

import { formatHour, type CellState } from "@/lib/booking/availability-grid"

/** Tile colours per slot state. Selected uses the ball accent, matching finished stepper steps. */
function cellClass(state: CellState, selected: boolean): string {
  if (selected) return "border border-ball-deep bg-ball text-ball-foreground"
  switch (state) {
    case "past":
      return "border border-transparent bg-surface-soft text-muted-foreground"
    case "booked":
      return "border border-transparent bg-line-soft text-disabled-foreground"
    case "held":
      return "border border-transparent bg-line-soft text-disabled-foreground"
    case "closed":
      return "border border-dashed border-closed-border bg-card text-closed"
    case "openplay":
      return "border border-border bg-muted text-muted-foreground"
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

const LEGEND: { label: string; swatch: string }[] = [
  { label: "Available", swatch: cellClass("available", false) },
  { label: "Selected", swatch: cellClass("available", true) },
  { label: "Held or booked", swatch: cellClass("booked", false) },
  { label: "Open Play", swatch: cellClass("openplay", false) },
  { label: "Closed", swatch: cellClass("closed", false) },
]

/** Key for the slot tile colours, plus the zone every time is shown in. */
function SlotLegend({ timezone }: { timezone: string }): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-muted-foreground">
      <ul aria-label="Slot key" className="flex flex-wrap gap-x-4 gap-y-2">
        {LEGEND.map((item) => (
          <li className="flex items-center gap-1.5" key={item.label}>
            <span
              aria-hidden="true"
              className={cn("size-3 rounded-[4px]", item.swatch)}
            />
            {item.label}
          </li>
        ))}
      </ul>
      <span>All times in {timezone}</span>
    </div>
  )
}

export { SlotLegend, cellClass, stateWord, timeLabel }
