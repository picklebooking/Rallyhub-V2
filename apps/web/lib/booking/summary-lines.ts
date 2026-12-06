import type { CourtAvailability } from "@workspace/shared"

import { sumPrices } from "./money.ts"
import type { SelectedCell } from "./selection.ts"

const HOUR_MS = 3_600_000

/** One court's picked hours, with back-to-back hours merged into ranges. */
type SummaryLine = {
  courtId: string
  courtName: string
  /** e.g. "9 AM – 11 AM, 2 PM – 3 PM" in the venue's time zone. */
  ranges: string
  hours: number
  /** Raw price ("1200.00"), or null while any slot on this court has no price. */
  price: string | null
  /** The cells behind this line, so a remove button can clear exactly them. */
  cells: SelectedCell[]
}

function formatTime(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  })
    .format(new Date(ms))
    .replace(":00", "")
}

/**
 * Groups the selected one-hour cells by court (in court-list order), merging
 * consecutive hours into a single range. Display only; the server prices the
 * booking.
 */
function buildSummaryLines(
  selected: readonly SelectedCell[],
  courts: readonly CourtAvailability[],
  timeZone: string
): SummaryLine[] {
  const lines: SummaryLine[] = []
  for (const court of courts) {
    const cells = selected
      .filter((cell) => cell.courtId === court.courtId)
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    if (cells.length === 0) continue
    const ranges: string[] = []
    let from = Date.parse(cells[0]!.start)
    let to = from + HOUR_MS
    for (const cell of cells.slice(1)) {
      const start = Date.parse(cell.start)
      if (start === to) to += HOUR_MS
      else {
        ranges.push(`${formatTime(from, timeZone)} – ${formatTime(to, timeZone)}`)
        from = start
        to = start + HOUR_MS
      }
    }
    ranges.push(`${formatTime(from, timeZone)} – ${formatTime(to, timeZone)}`)
    const prices = cells.map(
      (cell) => court.slots.find((slot) => slot.start === cell.start)?.price
    )
    lines.push({
      courtId: court.courtId,
      courtName: court.name,
      ranges: ranges.join(", "),
      hours: cells.length,
      price: prices.every((p): p is string => p != null) ? sumPrices(prices) : null,
      cells,
    })
  }
  return lines
}

export { buildSummaryLines }
export type { SummaryLine }
