"use client"

import { useState } from "react"
import type { ReservationStatus } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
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

import {
  ReservationReviewDialog,
  type AdminReservation,
} from "@/components/venue-admin/reservation-review-dialog"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useVenueBookings } from "@/hooks/venue-admin/use-venue-bookings"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
import {
  EMPTY_FILTERS,
  STATUS_LABELS,
  hasActiveFilters,
  rangeError,
  rangeLabel,
  toQuery,
  totalPages,
  type BookingsFilters,
} from "@/lib/venue-admin/bookings-filters"

const HEAD = "h-10 px-3 text-xs font-medium text-muted-foreground"
const CELL = "px-3 py-3.5 align-middle"
const PILL: Record<ReservationStatus, string> = {
  AWAITING_PAYMENT: "bg-ball text-ball-foreground",
  PAYMENT_SUBMITTED:
    "border border-dashed border-primary bg-blue-soft text-blue-soft-foreground",
  CONFIRMED: "bg-primary text-primary-foreground",
  CANCELLED: "bg-muted text-muted-foreground",
  EXPIRED: "bg-muted text-muted-foreground",
}

function BookingsPage() {
  const { venue, isPending: venuePending } = useSelectedVenue()
  const [filters, setFilters] = useState<BookingsFilters>(EMPTY_FILTERS)
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<AdminReservation | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)

  const error = rangeError(filters.from, filters.to)
  const effective: BookingsFilters = { ...filters, q: debouncedSearch }
  const query = useVenueBookings(
    venue?.id,
    error ? toQuery({ ...effective, from: "", to: "" }) : toQuery(effective)
  )
  const data = query.data
  const rows = data?.reservations ?? []
  const pages = data ? totalPages(data.total, data.pageSize) : 1
  const active = hasActiveFilters({ ...filters, q: search })

  const change = (patch: Partial<BookingsFilters>) =>
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }))

  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <header className="space-y-2">
        <h1 className="font-heading text-[clamp(26px,3vw,34px)] leading-[1.1] font-semibold tracking-[-0.02em]">
          Bookings
        </h1>
        <p className="max-w-prose text-muted-foreground">
          Every reservation at your venue. Filter by status or date, or search
          by reference or player.
        </p>
      </header>

      <section
        aria-label="Bookings"
        className="rounded-[24px] border border-border bg-card p-5 md:p-6"
      >
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-48 flex-1 basis-60 flex-col gap-1.5 text-sm font-medium">
            Search
            <Input
              className="min-h-11"
              onChange={(event) => {
                setSearch(event.target.value)
                setFilters((prev) => ({ ...prev, page: 1 }))
              }}
              placeholder="Reference, player name or email"
              type="search"
              value={search}
            />
          </label>
          <div className="flex flex-col gap-1.5 text-sm font-medium">
            <span id="status-label">Status</span>
            <Select
              onValueChange={(value) =>
                change({ status: value as BookingsFilters["status"] })
              }
              value={filters.status}
            >
              <SelectTrigger
                aria-labelledby="status-label"
                className="min-h-11 w-48"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="site-theme font-workspace">
                <SelectItem value="ALL">All statuses</SelectItem>
                {(Object.keys(STATUS_LABELS) as ReservationStatus[]).map(
                  (status) => (
                    <SelectItem key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </SelectItem>
                  )
                )}
              </SelectContent>
            </Select>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            From
            <Input
              className="min-h-11 w-40"
              onChange={(event) => change({ from: event.target.value })}
              type="date"
              value={filters.from}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            To
            <Input
              className="min-h-11 w-40"
              onChange={(event) => change({ to: event.target.value })}
              type="date"
              value={filters.to}
            />
          </label>
          {active ? (
            <Button
              className="min-h-11 rounded-full px-4"
              onClick={() => {
                setFilters(EMPTY_FILTERS)
                setSearch("")
              }}
              type="button"
              variant="ghost"
            >
              Clear filters
            </Button>
          ) : null}
        </div>
        {error ? (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        {venuePending || (query.isPending && !data) ? (
          <div className="mt-5 space-y-3">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : query.isError && !data ? (
          <div className="mt-5 flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(query.error, "Couldn’t load bookings.")}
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
        ) : rows.length === 0 ? (
          <p className="mt-5 text-sm text-muted-foreground">
            {active
              ? "No bookings match these filters."
              : "No bookings yet. They appear here as players reserve."}
          </p>
        ) : (
          <>
            <Table className={cn("mt-4", query.isFetching && "opacity-70")}>
              <TableHeader>
                <TableRow className="border-line-soft hover:bg-transparent">
                  <TableHead className={HEAD}>Reference</TableHead>
                  <TableHead className={HEAD}>Player</TableHead>
                  <TableHead className={HEAD}>Booking</TableHead>
                  <TableHead className={HEAD}>Status</TableHead>
                  <TableHead className={`${HEAD} text-right`}>Total</TableHead>
                  <TableHead className={HEAD}>
                    <span className="sr-only">Action</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const first = row.items[0]
                  const more = row.items.length - 1
                  return (
                    <TableRow
                      className="border-line-soft hover:bg-surface-soft"
                      key={row.reference}
                    >
                      <TableCell className={`${CELL} font-medium`}>
                        {row.reference}
                      </TableCell>
                      <TableCell className={CELL}>
                        <span className="block max-w-48 truncate font-medium">
                          {row.player.name ?? row.player.email}
                        </span>
                        {row.player.name ? (
                          <span className="block max-w-48 truncate text-muted-foreground">
                            {row.player.email}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className={CELL}>
                        {first ? (
                          <>
                            <span className="block font-medium">
                              {first.courtName}
                              {more > 0 ? ` +${more} more` : ""}
                            </span>
                            <span className="block text-muted-foreground">
                              {formatReservationTime(
                                first.start,
                                row.venue.timezone
                              )}
                            </span>
                          </>
                        ) : null}
                      </TableCell>
                      <TableCell className={CELL}>
                        <span
                          className={cn(
                            "inline-block rounded-full px-2.5 py-1 text-xs font-medium",
                            PILL[row.status]
                          )}
                        >
                          {STATUS_LABELS[row.status]}
                        </span>
                      </TableCell>
                      <TableCell
                        className={`${CELL} text-right font-semibold tabular-nums`}
                      >
                        {formatPrice(row.total)}
                      </TableCell>
                      <TableCell className={`${CELL} text-right`}>
                        <Button
                          className="min-h-11 rounded-full px-5"
                          onClick={() => setSelected(row)}
                          type="button"
                          variant="outline"
                        >
                          {row.status === "PAYMENT_SUBMITTED" ||
                          row.status === "AWAITING_PAYMENT"
                            ? "Review"
                            : "View"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground tabular-nums">
                {data
                  ? rangeLabel(data.total, data.page, data.pageSize)
                  : null}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  className="min-h-11 rounded-full px-4"
                  disabled={filters.page <= 1}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
                  }
                  type="button"
                  variant="outline"
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground tabular-nums">
                  Page {filters.page} of {pages}
                </span>
                <Button
                  className="min-h-11 rounded-full px-4"
                  disabled={filters.page >= pages}
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
                  }
                  type="button"
                  variant="outline"
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      {venue ? (
        <ReservationReviewDialog
          onClose={() => setSelected(null)}
          reservation={selected}
          venueId={venue.id}
        />
      ) : null}
    </div>
  )
}

export { BookingsPage }
