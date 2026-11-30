import type { VenueOpenPlayGame } from "@workspace/shared"

import { formatClock } from "@/lib/venue-admin/dashboard-view"

type GameTab = "upcoming" | "needs" | "past"
type VisibilityFilter = "all" | "public" | "link"
type GameStatus = "past" | "full" | "needs" | "open"

const STATUS_CHIP: Record<
  GameStatus,
  { label: string; tone: "neutral" | "primary" | "warn" | "ok" }
> = {
  past: { label: "Past", tone: "neutral" },
  full: { label: "Full", tone: "primary" },
  needs: { label: "Needs players", tone: "warn" },
  open: { label: "Open", tone: "ok" },
}

function isPast(game: VenueOpenPlayGame, now: Date | null): boolean {
  return now !== null && new Date(game.end).getTime() <= now.getTime()
}

function gameStatus(game: VenueOpenPlayGame, now: Date | null): GameStatus {
  if (isPast(game, now)) return "past"
  if (game.confirmedSeats >= game.capacity) return "full"
  if (game.confirmedSeats * 2 < game.capacity) return "needs"
  return "open"
}

/** Whether a game belongs under a tab. */
function inTab(
  game: VenueOpenPlayGame,
  tab: GameTab,
  now: Date | null
): boolean {
  const status = gameStatus(game, now)
  if (tab === "past") return status === "past"
  if (tab === "needs") return status === "needs"
  return status !== "past"
}

function matchesSearch(game: VenueOpenPlayGame, term: string): boolean {
  const needle = term.trim().toLowerCase()
  if (!needle) return true
  return (
    (game.hostName ?? "").toLowerCase().includes(needle) ||
    game.court.name.toLowerCase().includes(needle)
  )
}

function matchesVisibility(
  game: VenueOpenPlayGame,
  filter: VisibilityFilter
): boolean {
  if (filter === "all") return true
  return filter === "public" ? game.isPublic : !game.isPublic
}

function tabCounts(
  games: readonly VenueOpenPlayGame[],
  now: Date | null
): Record<GameTab, number> {
  const count = (tab: GameTab): number =>
    games.filter((game) => inTab(game, tab, now)).length
  return { upcoming: count("upcoming"), needs: count("needs"), past: count("past") }
}

/** Percentage of all seats taken across games, or null with no seats. */
function seatsFilledPercent(games: readonly VenueOpenPlayGame[]): number | null {
  const capacity = games.reduce((sum, game) => sum + game.capacity, 0)
  if (capacity === 0) return null
  const taken = games.reduce((sum, game) => sum + game.confirmedSeats, 0)
  return Math.round((taken / capacity) * 100)
}

function openSeats(games: readonly VenueOpenPlayGame[]): number {
  return games.reduce(
    (sum, game) => sum + Math.max(0, game.capacity - game.confirmedSeats),
    0
  )
}

/** "Wed, Dec 2" for a venue-local YYYY-MM-DD date. */
function formatGameDay(date: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00Z`))
}

/** "6:00 – 8:00 PM", or "11:00 AM – 1:00 PM" across noon. */
function formatGameTimes(start: string, end: string, timezone: string): string {
  const clock = (iso: string): string =>
    formatClock(iso, timezone).replace(/\s+/g, " ").toUpperCase()
  const from = clock(start)
  const to = clock(end)
  const [fromTime, fromMeridiem] = from.split(" ")
  const [, toMeridiem] = to.split(" ")
  return fromMeridiem === toMeridiem ? `${fromTime} – ${to}` : `${from} – ${to}`
}

/** "Nov 30 to Dec 6, 2026" for a week. */
function weekHeading(from: string, to: string): string {
  const fmt = (date: string, withYear: boolean): string =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
      ...(withYear ? { year: "numeric" } : {}),
    }).format(new Date(`${date}T00:00:00Z`))
  return `${fmt(from, false)} to ${fmt(to, true)}`
}

export {
  formatGameDay,
  formatGameTimes,
  gameStatus,
  inTab,
  isPast,
  matchesSearch,
  matchesVisibility,
  openSeats,
  seatsFilledPercent,
  STATUS_CHIP,
  tabCounts,
  weekHeading,
}
export type { GameStatus, GameTab, VisibilityFilter }
