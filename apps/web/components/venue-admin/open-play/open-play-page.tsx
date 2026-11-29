"use client"

import { useMemo } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import type { ColumnDef } from "@tanstack/react-table"
import type { VenueOpenPlayGame } from "@workspace/shared"
import { DataTable } from "@workspace/ui/components/data-table"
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
import { fillPercent, seatsLeftLabel } from "@/lib/venue-admin/open-play-view"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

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
  const timezone = data?.timezone
  const columns = useMemo<ColumnDef<VenueOpenPlayGame>[]>(
    () => [
      {
        id: "date",
        header: "Date",
        cell: ({ row }) =>
          timezone
            ? formatLongDate(localDate(new Date(row.original.start), timezone))
            : null,
      },
      {
        id: "when",
        header: "Time",
        cell: ({ row }) =>
          timezone ? (
            <span className="font-medium tabular-nums">
              {formatClock(row.original.start, timezone)} to{" "}
              {formatClock(row.original.end, timezone)}
            </span>
          ) : null,
      },
      {
        id: "court",
        header: "Court",
        cell: ({ row }) => row.original.court.name,
      },
      {
        id: "host",
        header: "Host",
        cell: ({ row }) => row.original.hostName ?? "Player",
      },
      {
        id: "seats",
        header: "Seats",
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <div
              aria-label={`${row.original.confirmedSeats} of ${row.original.capacity} seats filled`}
              className="h-2 w-24 overflow-hidden rounded-full bg-blue-soft"
              role="img"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{
                  width: `${fillPercent(row.original.confirmedSeats, row.original.capacity)}%`,
                }}
              />
            </div>
            <span className="tabular-nums">
              {row.original.confirmedSeats} of {row.original.capacity}
            </span>
            <span className="text-muted-foreground">
              {seatsLeftLabel(row.original.confirmedSeats, row.original.capacity)}
            </span>
          </div>
        ),
      },
      {
        id: "listing",
        header: "Listing",
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-block rounded-full px-2.5 py-1 text-xs font-medium",
              row.original.isPublic
                ? "bg-success-soft text-success-soft-foreground"
                : "bg-muted text-muted-foreground"
            )}
          >
            {row.original.isPublic ? "Public" : "Private"}
          </span>
        ),
      },
    ],
    [timezone]
  )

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

      <section aria-label="Open Play games">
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
        ) : !data ? null : (
          <DataTable
            columns={columns}
            data={data.games}
            isFetching={query.isFetching}
            noResultsMessage="No Open Play games this week. They show up here when a player opens seats on a confirmed booking."
            pageSizeOptions={[10, 25, 50]}
            popoverClassName="site-theme font-workspace"
          />
        )}
      </section>
    </div>
  )
}

export { OpenPlayPage }
