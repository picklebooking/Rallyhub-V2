/** Preview/gallery fixture only. Public venue browsing uses the API. Removed from checkout in Task 11. */
/**
 * SAMPLE DATA until the availability API exists. Ported from the Court Blue
 * VenueBooking board's deterministic status() function so the grid looks
 * identical to the design. Nothing here is real availability or pricing.
 */
import type { CellState } from "./availability-grid.ts"

export const OPEN_HOUR = 6
export const CLOSE_HOUR = 23
/** The board's "now" hour, used when the caller does not supply one. */
const BOARD_NOW_HOUR = 17

export const SAMPLE_COURTS: { name: string; sub: string }[] = [
  { name: "Court 1", sub: "Indoor AC" },
  { name: "Court 2", sub: "Indoor AC" },
  { name: "Court 3", sub: "Indoor AC" },
  { name: "Court 4", sub: "Indoor AC" },
  { name: "Court 5", sub: "Show court" },
  { name: "Court 6", sub: "Indoor" },
]

/** court is a 0-based index, hour is 24h (6 = 6 AM). */
export function getSampleCellState(
  day: number,
  court: number,
  hour: number,
  nowHour: number = BOARD_NOW_HOUR
): CellState {
  if (day === 0 && hour < nowHour) return "past"
  if (court === 2 && (hour === 18 || hour === 19)) return "openplay"
  if (court === 5 && hour === 12) return "closed"
  if (court === 1 && (hour === 19 || hour === 20)) return "available"
  const seed = day * 7 + 3
  const v = (court * 13 + hour * 7 + seed) % 10
  if (hour >= 17) return v < 6 ? "booked" : "available"
  return v < 3 ? "booked" : "available"
}

/** Peso price per hour: the venue's listed rate, plus a modest evening uplift. */
export function getSamplePrice(hour: number, basePrice: number): number | null {
  if (hour < OPEN_HOUR || hour > CLOSE_HOUR) return null
  return hour >= 17 ? basePrice + 100 : basePrice
}

export function countOpenCells(day: number, nowHour: number): number {
  let n = 0
  for (let c = 0; c < SAMPLE_COURTS.length; c++)
    for (let h = OPEN_HOUR; h <= CLOSE_HOUR; h++)
      if (getSampleCellState(day, c, h, nowHour) === "available") n++
  return n
}
