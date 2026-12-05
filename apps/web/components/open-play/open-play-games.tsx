import Link from "next/link"
import type { ReactNode } from "react"
import { ChevronRightIcon } from "lucide-react"
import type { OpenPlayListing } from "@workspace/shared"

import { OpenPlayCard } from "@/components/open-play/open-play-card"
import { OPEN_PLAY_GRID_CLASS } from "@/components/open-play/open-play-card-skeleton"
import { useViewerTimeZone } from "@/hooks/use-viewer-time-zone"
import { formatGameTime } from "@/lib/open-play/game-time"
import { groupGamesByDay, orderGames } from "@/lib/open-play/list-order"
import { getDayLabel } from "@/lib/open-play/ticket-state"

type OpenPlayGamesProps = {
  games: readonly OpenPlayListing[]
  /** Group under sticky day headers (no date filter), else one flat list. */
  groupByDay: boolean
  /** One clock for the whole page so every label agrees. */
  now: Date
  actionFor: (listing: OpenPlayListing) => ReactNode
  onVenueClick?: (venueId: string, venueName: string) => void
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`
}

/** One quiet row for a full game; links to its venue. */
function FullGameRow({ listing }: { listing: OpenPlayListing }) {
  const viewerZone = useViewerTimeZone()
  const { time, zone } = formatGameTime(
    listing.startsAt,
    listing.venue.timezone,
    viewerZone
  )
  const meta = [listing.court.name, listing.venue.city]
    .filter(Boolean)
    .join(" · ")

  return (
    <li className="border-b border-border">
      <Link
        className="grid min-h-14 grid-cols-[auto_minmax(0,1fr)_auto_1rem] items-center gap-x-3.5 rounded-lg px-1.5 py-2 text-muted-foreground transition-colors outline-none hover:bg-surface-soft hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset md:gap-x-4"
        href={`/venues/${listing.venue.slug}`}
      >
        <b className="text-base font-bold whitespace-nowrap text-foreground tabular-nums">
          {time}
          {zone ? (
            <span className="ml-1 text-[13px] font-medium text-muted-foreground">
              {zone}
            </span>
          ) : null}
        </b>
        <span className="min-w-0 text-[15px]">
          <span className="block truncate">{listing.venue.name}</span>
          {meta ? (
            <small className="block truncate text-[13px]">{meta}</small>
          ) : null}
        </span>
        <em className="text-sm font-semibold whitespace-nowrap not-italic">
          Full
          <span className="hidden min-[400px]:inline">
            {" "}
            · {listing.capacity} of {listing.capacity}
          </span>
          <span className="sr-only">, view venue</span>
        </em>
        <ChevronRightIcon aria-hidden="true" className="size-4" />
      </Link>
    </li>
  )
}

function GameGroup({
  open,
  full,
  dayFor,
  actionFor,
  onVenueClick,
  emptyText,
}: {
  open: readonly OpenPlayListing[]
  full: readonly OpenPlayListing[]
  dayFor: (listing: OpenPlayListing) => string
  actionFor: OpenPlayGamesProps["actionFor"]
  onVenueClick?: OpenPlayGamesProps["onVenueClick"]
  emptyText?: string
}) {
  return (
    <>
      {open.length > 0 ? (
        <ul className={OPEN_PLAY_GRID_CLASS}>
          {open.map((listing) => (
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
      ) : emptyText ? (
        <p className="py-1 text-[15px] text-muted-foreground">{emptyText}</p>
      ) : null}
      {full.length > 0 ? (
        <div className={open.length > 0 ? "mt-5" : "mt-2"}>
          <p className="mb-1.5 text-[15px] font-semibold text-muted-foreground">
            {plural(full.length, "full game")}
          </p>
          <ul className="border-t border-border">
            {full.map((listing) => (
              <FullGameRow key={listing.id} listing={listing} />
            ))}
          </ul>
        </div>
      ) : null}
    </>
  )
}

/**
 * Open Play games, ordered with open seats first and full games folded into
 * quiet rows. Grouped by venue-local day under sticky headers, or flat when a
 * date filter is set. Ordering is client-side, so it only covers the loaded
 * page.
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
        <GameGroup
          actionFor={actionFor}
          dayFor={(listing) =>
            getDayLabel(listing.startsAt, listing.venue.timezone, now)
          }
          full={full}
          onVenueClick={onVenueClick}
          open={open}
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
              <b className="text-[22px] leading-tight font-bold tracking-[-0.01em]">
                {day.label}
              </b>
              <span className="text-sm font-normal text-muted-foreground">
                {day.date ? `${day.date} · ` : ""}
                {plural(total, "game")}, {day.open.length} with seats
              </span>
            </h2>
            <GameGroup
              actionFor={actionFor}
              dayFor={() => ""}
              emptyText="No seats left this day."
              full={day.full}
              onVenueClick={onVenueClick}
              open={day.open}
            />
          </section>
        )
      })}
    </div>
  )
}

export { OpenPlayGames }
