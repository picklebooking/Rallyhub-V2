"use client"

import Link from "next/link"
import type { VenueOpenPlayGame } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"

import { BTN_SM } from "@/components/venue-admin/overview/button-styles"
import { SectionError } from "@/components/venue-admin/overview/section-state"
import {
  ListRow,
  ProgressBar,
  SectionCard,
  SectionHeader,
  StatusChip,
} from "@/components/venue-admin/ui"
import { useVenueOpenPlay } from "@/hooks/venue-admin/use-venue-open-play"
import { formatClock, shiftDate } from "@/lib/venue-admin/dashboard-view"
import { fillPercent } from "@/lib/venue-admin/open-play-view"

const SHOWN = 3

function dayLabel(
  game: VenueOpenPlayGame,
  today: string,
  timezone: string
): string {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(game.start))
  if (day === today) return "Today"
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    weekday: "short",
  }).format(new Date(game.start))
}

/** Next Open Play games in the coming week with how full each one is. */
function UpcomingOpenPlay({
  venueId,
  today,
  now,
  href,
}: {
  venueId: string
  today: string
  now: Date | null
  href: string
}): React.JSX.Element {
  const query = useVenueOpenPlay(venueId, today, shiftDate(today, 7))
  const timezone = query.data?.timezone ?? "UTC"
  const games = (query.data?.games ?? [])
    .filter((game) => !now || Date.parse(game.end) > now.getTime())
    .slice(0, SHOWN)

  return (
    <SectionCard aria-labelledby="op-h">
      <SectionHeader
        actions={
          <Button asChild className={BTN_SM} variant="outline">
            <Link href={href}>All games</Link>
          </Button>
        }
        description="Seats filled"
        id="op-h"
        title="Upcoming Open Play"
      />
      {query.isPending ? (
        <p className="px-5 py-4 text-muted-foreground" role="status">
          Loading games…
        </p>
      ) : query.isError ? (
        <div className="p-3">
          <SectionError
            error={query.error}
            onRetry={() => void query.refetch()}
            title="We couldn't load Open Play"
          />
        </div>
      ) : games.length === 0 ? (
        <p className="px-5 py-4 text-muted-foreground">
          No Open Play games in the next 7 days.
        </p>
      ) : (
        games.map((game) => {
          const percent = fillPercent(game.confirmedSeats, game.capacity)
          const full = game.confirmedSeats >= game.capacity
          const tone = full || percent >= 50 ? "ok" : "warn"
          return (
            <ListRow
              key={game.bookingId}
              subtitle={
                <>
                  <span>
                    {game.hostName ? `Hosted by ${game.hostName}` : "Open Play"}
                  </span>
                  <ProgressBar
                    className="mt-2"
                    label={`${game.confirmedSeats} of ${game.capacity} seats filled`}
                    tone={tone}
                    value={percent}
                  />
                </>
              }
              title={`${dayLabel(game, today, timezone)} ${formatClock(game.start, timezone)} · ${game.court.name}`}
              trailing={
                <StatusChip tone={full ? "primary" : tone}>
                  {full ? "Full" : `${game.confirmedSeats} / ${game.capacity}`}
                </StatusChip>
              }
            />
          )
        })
      )}
    </SectionCard>
  )
}

export { UpcomingOpenPlay }
