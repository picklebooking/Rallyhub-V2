import type { OpenPlayListing } from "@workspace/shared"

import { venueDate } from "../booking/dates.ts"
import { getDayLabel, getTicketState } from "./ticket-state.ts"
import type { TicketState } from "./ticket-state.ts"

/** The fields ordering and grouping read, so tests need not build a full listing. */
type OrderableGame = Pick<
  OpenPlayListing,
  "startsAt" | "capacity" | "confirmedSeats" | "isFull"
> & { venue: Pick<OpenPlayListing["venue"], "timezone"> }

/** Seat state of a listing. The API's `isFull` wins over the seat count. */
export function listingState(
  game: Pick<OpenPlayListing, "capacity" | "confirmedSeats" | "isFull">
): TicketState {
  return game.isFull ? "full" : getTicketState(game.capacity, game.confirmedSeats)
}

function byStart(a: OrderableGame, b: OrderableGame): number {
  return Date.parse(a.startsAt) - Date.parse(b.startsAt)
}

/**
 * Splits games into those with a seat left and full ones, each in start
 * order. Sorting is client-side, so it only orders the page that is loaded.
 */
export function orderGames<T extends OrderableGame>(
  games: readonly T[]
): { open: T[]; full: T[] } {
  const sorted = [...games].sort(byStart)
  return {
    open: sorted.filter((game) => listingState(game) !== "full"),
    full: sorted.filter((game) => listingState(game) === "full"),
  }
}

export type GameDay<T> = {
  /** Venue-local calendar date, `YYYY-MM-DD`. */
  key: string
  /** "Today", "Tomorrow" or "Sat · Dec 12". */
  label: string
  /** "Sat · Dec 5": the date beside a Today/Tomorrow label, "" otherwise. */
  date: string
  open: T[]
  full: T[]
}

/** `timeZone` if Intl accepts it, else "UTC", so grouping never throws. */
function safeZone(timeZone: string): string {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone })
    return timeZone
  } catch {
    return "UTC"
  }
}

const WEEKDAY_FORMAT = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  timeZone: "UTC",
})
const MONTH_DAY_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

/** "Sat · Dec 5" for a `YYYY-MM-DD` key, the same style as `getDayLabel`. */
function formatDateKey(key: string): string {
  const noon = Date.parse(`${key}T12:00:00Z`)
  return `${WEEKDAY_FORMAT.format(noon)} · ${MONTH_DAY_FORMAT.format(noon)}`
}

/**
 * Groups games by the calendar day at their venue, days in order, and orders
 * each day with `orderGames`. `now` decides Today and Tomorrow; pass one
 * value from the page so every card agrees. An invalid venue zone falls back
 * to UTC, like `formatGameTime`.
 *
 * Assumes listed venues share one zone (today all are Asia/Manila). Keys are
 * venue-local dates, so with mixed zones a group still holds one calendar
 * date, and its Today/Tomorrow label is read in the zone of its first game
 * in input order.
 */
export function groupGamesByDay<T extends OrderableGame>(
  games: readonly T[],
  now: Date
): GameDay<T>[] {
  const days = new Map<string, T[]>()
  for (const game of games) {
    const start = new Date(game.startsAt)
    if (Number.isNaN(start.getTime())) continue
    const key = venueDate(start, safeZone(game.venue.timezone))
    const day = days.get(key)
    if (day) day.push(game)
    else days.set(key, [game])
  }

  return [...days.keys()].sort().map((key) => {
    const dayGames = days.get(key) ?? []
    const first = dayGames[0]!
    const label = getDayLabel(first.startsAt, safeZone(first.venue.timezone), now)
    const friendly = label === "Today" || label === "Tomorrow"
    return {
      key,
      label,
      date: friendly ? formatDateKey(key) : "",
      ...orderGames(dayGames),
    }
  })
}
