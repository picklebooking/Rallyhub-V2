import { venueDate } from "../booking/dates.ts"

/** Seat state of an Open Play game, derived from capacity and confirmed seats. */
export type TicketState = "open" | "last-seat" | "full"

/**
 * open: two or more seats left. last-seat: exactly one. full: none left
 * (also when capacity is 0, negative or not finite, or confirmed seats exceed
 * capacity). A non-finite `confirmedSeats` counts as 0.
 */
export function getTicketState(
  capacity: number,
  confirmedSeats: number
): TicketState {
  if (!Number.isFinite(capacity) || capacity <= 0) return "full"
  const left = capacity - (Number.isFinite(confirmedSeats) ? confirmedSeats : 0)
  if (left <= 0) return "full"
  return left === 1 ? "last-seat" : "open"
}

const DAY_MS = 24 * 60 * 60 * 1000
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTH = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

/**
 * Friendly day label for a game: "Today", "Tomorrow", else "Sat · Dec 5".
 * Calendar days are read in the venue's `timeZone` (never the browser's), so
 * server and client render the same text. Returns "" for an invalid ISO
 * string or `now`; never throws. `now` is passed in for the same
 * reason and to keep the helper pure.
 */
export function getDayLabel(
  startsAtIso: string,
  timeZone: string,
  now: Date
): string {
  const start = new Date(startsAtIso)
  if (Number.isNaN(start.getTime()) || Number.isNaN(now.getTime())) return ""
  const startDay = venueDate(start, timeZone)
  const today = venueDate(now, timeZone)
  if (startDay === today) return "Today"

  const startNoon = Date.parse(`${startDay}T12:00:00Z`)
  const todayNoon = Date.parse(`${today}T12:00:00Z`)
  if (startNoon - todayNoon === DAY_MS) return "Tomorrow"

  const d = new Date(startNoon)
  return `${DOW[d.getUTCDay()]} · ${MONTH[d.getUTCMonth()]} ${d.getUTCDate()}`
}
