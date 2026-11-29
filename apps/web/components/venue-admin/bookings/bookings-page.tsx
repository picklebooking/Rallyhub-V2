"use client"

import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import type { ReservationStatus } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import { DataTable } from "@workspace/ui/components/data-table"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Skeleton } from "@workspace/ui/components/skeleton"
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
  type BookingsFilters,
} from "@/lib/venue-admin/bookings-filters"

const PAGE_SIZES = [10, 25, 50, 100]
const WRAP = "whitespace-normal"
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
  const [pageSize, setPageSize] = useState(25)
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<AdminReservation | null>(null)
  const debouncedSearch = useDebouncedValue(search, 300)

  const error = rangeError(filters.from, filters.to)
  const effective: BookingsFilters = { ...filters, q: debouncedSearch }
  const query = useVenueBookings(venue?.id, {
    ...toQuery(error ? { ...effective, from: "", to: "" } : effective),
    pageSize,
  })
  const data = query.data
  const active = hasActiveFilters({ ...filters, q: search })

  const change = (patch: Partial<BookingsFilters>) =>
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }))

  const columns = useMemo<ColumnDef<AdminReservation>[]>(
    () => [
      {
        id: "reference",
        header: "Reference",
        cell: ({ row }) => (
          <span className="font-medium">{row.original.reference}</span>
        ),
      },
      {
        id: "player",
        header: "Player",
        cell: ({ row }) => (
          <div className={`${WRAP} min-w-36`}>
            <span className="block font-medium">
              {row.original.player.name ?? row.original.player.email}
            </span>
            {row.original.player.name ? (
              <span className="block text-muted-foreground">
                {row.original.player.email}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        id: "booking",
        header: "Booking",
        cell: ({ row }) => {
          const first = row.original.items[0]
          const more = row.original.items.length - 1
          return first ? (
            <div className={`${WRAP} min-w-40`}>
              <span className="block font-medium">
                {first.courtName}
                {more > 0 ? ` +${more} more` : ""}
              </span>
              <span className="block text-muted-foreground">
                {formatReservationTime(first.start, row.original.venue.timezone)}
              </span>
            </div>
          ) : null
        },
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-block rounded-full px-2.5 py-1 text-xs font-medium",
              PILL[row.original.status]
            )}
          >
            {STATUS_LABELS[row.original.status]}
          </span>
        ),
      },
      {
        id: "total",
        header: () => <div className="text-right">Total</div>,
        cell: ({ row }) => (
          <div className="text-right font-semibold tabular-nums">
            {formatPrice(row.original.total)}
          </div>
        ),
      },
      {
        id: "action",
        enableHiding: false,
        header: () => <span className="sr-only">Action</span>,
        cell: ({ row }) => {
          const actionable =
            row.original.status === "PAYMENT_SUBMITTED" ||
            row.original.status === "AWAITING_PAYMENT"
          return (
            <div className="text-right">
              <Button
                onClick={() => setSelected(row.original)}
                size="sm"
                type="button"
                variant={actionable ? "default" : "outline"}
              >
                {actionable ? "Review" : "View"}
              </Button>
            </div>
          )
        },
      },
    ],
    []
  )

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

      <section aria-label="Bookings" className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-48 flex-1 basis-60 flex-col gap-1.5 text-sm font-medium">
            Search
            <Input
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
              <SelectTrigger aria-labelledby="status-label" className="w-48">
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
              className="w-40"
              onChange={(event) => change({ from: event.target.value })}
              type="date"
              value={filters.from}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            To
            <Input
              className="w-40"
              onChange={(event) => change({ to: event.target.value })}
              type="date"
              value={filters.to}
            />
          </label>
          {active ? (
            <Button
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
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        {venuePending || (query.isPending && !data) ? (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : query.isError && !data ? (
          <div className="flex flex-wrap items-center gap-3" role="alert">
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(query.error, "Couldn’t load bookings.")}
            </p>
            <Button
              onClick={() => void query.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={data?.reservations ?? []}
            isFetching={query.isFetching}
            manualPagination={{
              pageIndex: filters.page - 1,
              pageSize,
              rowCount: data?.total ?? 0,
              onPaginationChange: (next) => {
                if (next.pageSize !== pageSize) {
                  setPageSize(next.pageSize)
                  setFilters((prev) => ({ ...prev, page: 1 }))
                } else {
                  setFilters((prev) => ({ ...prev, page: next.pageIndex + 1 }))
                }
              },
            }}
            noResultsMessage={
              active
                ? "No bookings match these filters."
                : "No bookings yet. They appear here as players reserve."
            }
            pageSizeOptions={PAGE_SIZES}
            popoverClassName="site-theme font-workspace"
            summary={
              data ? rangeLabel(data.total, data.page, data.pageSize) : null
            }
          />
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
