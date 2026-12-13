import type { ReactNode } from "react"
import type { OpenPlayListing } from "@workspace/shared"

import { OpenPlayCard } from "@/components/open-play/open-play-card"
import { OPEN_PLAY_GRID_CLASS } from "@/components/open-play/open-play-card-skeleton"
import { groupGamesByDay, orderGames } from "@/lib/open-play/list-order"
import { getDayLabel } from "@/lib/open-play/ticket-state"

type OpenPlayGamesProps = {
  games: readonly OpenPlayListing[]
  /** Group under sticky day headers (no date filter), else one flat list. */
  groupByDay: boolean
  /** One clock for the whole page so every label agrees. */
  now: Date
  /** Action for every game, full ones included. */
  actionFor: (listing: OpenPlayListing) => ReactNode
  onVenueClick?: (venueId: string, venueName: string) => void
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

function GameGrid({
  games,
  dayFor,
  actionFor,
  onVenueClick,
}: {
  games: readonly OpenPlayListing[]
  dayFor: (listing: OpenPlayListing) => string
  actionFor: OpenPlayGamesProps["actionFor"]
  onVenueClick?: OpenPlayGamesProps["onVenueClick"]
}) {
  return (
    <ul className={OPEN_PLAY_GRID_CLASS}>
      {games.map((listing) => (
        <OpenPlayCard
          action={actionFor(listing)}
          as="li"
          day={dayFor(listing)}
          key={listing.id}
          listing={listing}
          onVenueClick={onVenueClick}
        />
      ))}
    </ul>
  )
}

/**
 * Open Play games as ticket cards, games with open seats first and full ones
 * after (calm full variant), each part in start order. Grouped by
 * venue-local day under sticky headers, or flat when a date filter is set
 * (then each stub carries its day). Ordering is client-side, so it only
 * covers the loaded page.
 */
function OpenPlayGames({
  games,
  groupByDay,
  now,
  actionFor,
  onVenueClick,
}: OpenPlayGamesProps) {
  if (!groupByDay) {
    const { open, full } = orderGames(games)
    return (
      <div>
        {/* Keeps the outline h1 -> h2 -> h3 (card venues) with no day headers. */}
        <h2 className="sr-only">Games</h2>
        <GameGrid
          actionFor={actionFor}
          dayFor={(listing) =>
            getDayLabel(listing.startsAt, listing.venue.timezone, now)
          }
          games={[...open, ...full]}
          onVenueClick={onVenueClick}
        />
      </div>
    )
  }

  return (
    <div className="grid gap-8">
      {groupGamesByDay(games, now).map((day) => {
        const headingId = `open-play-day-${day.key}`
        const total = day.open.length + day.full.length
        return (
          <section aria-labelledby={headingId} key={day.key}>
            <h2
              className="sticky top-16 z-10 mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border bg-background pt-3 pb-2.5 md:top-0"
              id={headingId}
            >
              <span className="font-heading text-[22px] leading-tight font-semibold tracking-[-0.01em]">
                {day.label}
              </span>
              <span className="text-sm font-normal text-muted-foreground">
                {day.date ? `${day.date} · ` : ""}
                {plural(total, "game")},{" "}
                {day.open.length > 0
                  ? `${day.open.length} with seats`
                  : "no seats left"}
              </span>
            </h2>
            <GameGrid
              actionFor={actionFor}
              dayFor={() => ""}
              games={[...day.open, ...day.full]}
              onVenueClick={onVenueClick}
            />
          </section>
        )
      })}
    </div>
  )
}

export { OpenPlayGames }
