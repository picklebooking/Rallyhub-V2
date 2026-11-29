"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { useNow } from "@/hooks/venue-admin/use-now"
import { useVenueOpenPlay } from "@/hooks/venue-admin/use-venue-open-play"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { weekLabel, weekRange } from "@/lib/venue-admin/calendar-view"
import {
  formatClock,
  formatLongDate,
  localDate,
  shiftDate,
} from "@/lib/venue-admin/dashboard-view"
import {
  fillPercent,
  groupByDate,
  seatsLeftLabel,
} from "@/lib/venue-admin/open-play-view"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

const HEAD = "h-10 px-3 text-xs font-medium text-muted-foreground"
const CELL = "px-3 py-3.5 align-middle"
const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/

function OpenPlayPage() {
  const { venue, venues, isPending } = useSelectedVenue()
  const params = useSearchParams()
  const now = useNow()
  const requested = params.get("week")
  const anchor = requested && DATE_PARAM.test(requested) ? requested : null
  const range = weekRange(anchor ?? new Date().toISOString().slice(0, 10))
  const query = useVenueOpenPlay(venue?.id, range.from, range.to)
  const data = query.data

  const today = data && now ? localDate(now, data.timezone) : null
  const thisWeekShown = today !== null && range.days.includes(today)
  const link = (week: string | undefined) =>
    withVenueParam(
      week ? `/venue-admin/open-play?week=${week}` : "/venue-admin/open-play",
      venue?.id,
      venues.length
    )
  const groups = data
    ? groupByDate(data.games, (start) => localDate(new Date(start), data.timezone))
    : []

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em]">
            Open Play
          </h1>
          <p className="max-w-prose text-muted-foreground">
            Games where players have opened their spare seats.{" "}
            {weekLabel(range.from, range.to)}
            {data ? ` · times in ${data.timezone}` : ""}
          </p>
        </div>
        <nav aria-label="Change week" className="flex items-center gap-2">
          <Button asChild className="min-h-11 min-w-11 rounded-full" size="icon" variant="outline">
            <Link aria-label="Previous week" href={link(shiftDate(range.from, -7))}>
              <RiArrowLeftSLine />
            </Link>
          </Button>
          <Button
            asChild
            className="min-h-11 rounded-full px-5"
            variant={thisWeekShown ? "default" : "outline"}
          >
            <Link href={link(undefined)}>This week</Link>
          </Button>
          <Button asChild className="min-h-11 min-w-11 rounded-full" size="icon" variant="outline">
            <Link aria-label="Next week" href={link(shiftDate(range.from, 7))}>
              <RiArrowRightSLine />
            </Link>
          </Button>
        </nav>
      </header>

      <section
        aria-label="Open Play games"
        className="rounded-[24px] border border-border bg-card p-5 md:p-6"
      >
        {isPending || (query.isPending && !data) ? (
          <div className="space-y-3" role="status">
            <span className="sr-only">Loading games…</span>
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : query.isError && !data ? (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(query.error, "Couldn’t load Open Play games.")}
            </p>
            <Button
              className="min-h-11 rounded-full"
              onClick={() => void query.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : !data || data.games.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No Open Play games this week. They show up here when a player opens
            seats on a confirmed booking.
          </p>
        ) : (
          <Table className={cn(query.isFetching && "opacity-70")}>
            <TableHeader>
              <TableRow className="border-line-soft hover:bg-transparent">
                <TableHead className={HEAD}>When</TableHead>
                <TableHead className={HEAD}>Court</TableHead>
                <TableHead className={HEAD}>Host</TableHead>
                <TableHead className={HEAD}>Seats</TableHead>
                <TableHead className={HEAD}>Listing</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.flatMap((group) => [
                <TableRow
                  className="border-line-soft bg-surface-soft hover:bg-surface-soft"
                  key={`d-${group.date}`}
                >
                  <TableCell
                    className="px-3 py-2 text-xs font-semibold text-muted-foreground"
                    colSpan={5}
                  >
                    {formatLongDate(group.date)}
                  </TableCell>
                </TableRow>,
                ...group.games.map((game) => (
                  <TableRow
                    className="border-line-soft hover:bg-surface-soft"
                    key={game.bookingId}
                  >
                    <TableCell className={`${CELL} font-semibold tabular-nums`}>
                      {formatClock(game.start, data.timezone)} to{" "}
                      {formatClock(game.end, data.timezone)}
                    </TableCell>
                    <TableCell className={CELL}>{game.court.name}</TableCell>
                    <TableCell className={`${CELL} max-w-40 truncate`}>
                      {game.hostName ?? "Player"}
                    </TableCell>
                    <TableCell className={CELL}>
                      <div className="flex items-center gap-3">
                        <div
                          aria-label={`${game.confirmedSeats} of ${game.capacity} seats filled`}
                          className="h-2 w-24 overflow-hidden rounded-full bg-blue-soft"
                          role="img"
                        >
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${fillPercent(game.confirmedSeats, game.capacity)}%`,
                            }}
                          />
                        </div>
                        <span className="tabular-nums">
                          {game.confirmedSeats} of {game.capacity}
                        </span>
                        <span className="text-muted-foreground">
                          {seatsLeftLabel(game.confirmedSeats, game.capacity)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className={CELL}>
                      <span
                        className={cn(
                          "inline-block rounded-full px-2.5 py-1 text-xs font-medium",
                          game.isPublic
                            ? "bg-success-soft text-success-soft-foreground"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {game.isPublic ? "Public" : "Private"}
                      </span>
                    </TableCell>
                  </TableRow>
                )),
              ])}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  )
}

export { OpenPlayPage }
