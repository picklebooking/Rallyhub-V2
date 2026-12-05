"use client"

import { useState } from "react"
import { Download, Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { ManualBookingDialog } from "@/components/venue-admin/bookings/manual-booking-dialog"
import { BookingsKpis } from "@/components/venue-admin/bookings/bookings-kpis"
import { BookingsPager } from "@/components/venue-admin/bookings/bookings-pager"
import { BookingsTable } from "@/components/venue-admin/bookings/bookings-table"
import { BookingsToolbar } from "@/components/venue-admin/bookings/bookings-toolbar"
import { monthRange } from "@/components/venue-admin/bookings/booking-view"
import {
  ReservationReviewDialog,
  type AdminReservation,
} from "@/components/venue-admin/reservation-review-dialog"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import {
  PageHeader,
  PaginationBar,
  TableCard,
  UnderlineTabs,
} from "@/components/venue-admin/ui"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { useExportBookings } from "@/hooks/venue-admin/use-export-bookings"
import { useCourts } from "@/hooks/venue-admin/use-courts"
import { useVenueBookings } from "@/hooks/venue-admin/use-venue-bookings"
import { useVenueDashboard } from "@/hooks/venue-admin/use-venue-dashboard"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  EMPTY_FILTERS,
  PAGE_SIZE,
  STATUS_LABELS,
  applyFilterPatch,
  hasActiveFilters,
  rangeError,
  rangeLabel,
  toExportQuery,
  toQuery,
  totalPages,
  type BookingsFilters,
} from "@/lib/venue-admin/bookings-filters"

const TAB_ORDER = [
  "ALL",
  "AWAITING_PAYMENT",
  "PAYMENT_SUBMITTED",
  "CONFIRMED",
  "CANCELLED",
  "EXPIRED",
] as const

function BookingsPage(): React.JSX.Element {
  const { venue, isPending: venuePending } = useSelectedVenue()
  const [filters, setFilters] = useState<BookingsFilters>(EMPTY_FILTERS)
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<AdminReservation | null>(null)
  const [adding, setAdding] = useState(false)
  const debouncedSearch = useDebouncedValue(search, 300)

  const dashboard = useVenueDashboard(venue?.id)
  const courtsQuery = useCourts(venue?.id)
  const allCourts = (courtsQuery.data ?? []).map((court) => ({
    courtId: court.id,
    name: court.name,
  }))
  // Only active courts can take a new booking; history can be filtered by any court.
  const activeCourts = (courtsQuery.data ?? [])
    .filter((court) => court.status === "ACTIVE")
    .map((court) => ({ courtId: court.id, name: court.name }))
  const timezone = dashboard.data?.timezone
  const today = dashboard.data?.date
  const month = today ? monthRange(today) : undefined
  const monthly = useVenueBookings(month ? venue?.id : undefined, {
    status: "CONFIRMED",
    ...month,
    page: 1,
    pageSize: 1,
  })
  const completed = useVenueBookings(month ? venue?.id : undefined, {
    completed: true,
    ...month,
    page: 1,
    pageSize: 1,
  })

  const error = rangeError(filters.from, filters.to)
  const effective: BookingsFilters = { ...filters, q: debouncedSearch }
  // An inverted range is shown as an error and ignored by the list and the export.
  const guarded: BookingsFilters = error
    ? { ...effective, from: "", to: "" }
    : effective
  const query = useVenueBookings(venue?.id, toQuery(guarded))
  const data = query.data
  const exporting = useExportBookings(venue?.id)
  const active = hasActiveFilters({ ...filters, q: search })

  const change = (patch: Partial<BookingsFilters>): void =>
    setFilters((prev) => applyFilterPatch(prev, patch))

  const tabs = TAB_ORDER.map((value) => ({
    value,
    label: value === "ALL" ? "All" : STATUS_LABELS[value],
    count: value === filters.status && data ? data.total : undefined,
  }))
  const isLoading = venuePending || (query.isPending && !data)

  return (
    <>
      <PageHeader
        actions={
          <>
            <Button
              className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
              disabled={!venue || exporting.isPending || error !== null}
              onClick={() => exporting.mutate(toExportQuery(guarded))}
              type="button"
              variant="outline"
            >
              <Download className="size-4" />
              {exporting.isPending ? "Exporting…" : "Export CSV"}
            </Button>
            <Button
              className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
              disabled={!venue || !timezone || activeCourts.length === 0}
              onClick={() => setAdding(true)}
              type="button"
            >
              <Plus className="size-4" />
              Manual booking
            </Button>
          </>
        }
        description="Review, confirm and manage every reservation at this venue."
        eyebrow="Operate"
        title="Bookings"
      />

      <BookingsKpis
        completedThisMonth={completed.data?.total}
        confirmedThisMonth={monthly.data?.total}
        notYetPaid={dashboard.data?.kpis.bookings.notYetPaid}
        today={dashboard.data?.kpis.bookings.total}
        toVerify={dashboard.data?.kpis.paymentsToVerify.count}
      />

      <TableCard
        footer={
          data ? (
            <PaginationBar
              summary={
                data.total === 0
                  ? "0 bookings"
                  : `Showing ${rangeLabel(data.total, data.page, data.pageSize)} bookings`
              }
            >
              <BookingsPager
                onPage={(page) => setFilters((prev) => ({ ...prev, page }))}
                page={data.page}
                pages={totalPages(data.total, PAGE_SIZE)}
              />
            </PaginationBar>
          ) : null
        }
        header={
          <>
            <BookingsToolbar
              courtId={filters.courtId}
              courts={allCourts}
              from={filters.from}
              onCourtChange={(courtId) => change({ courtId })}
              onRangeChange={(range) => change(range)}
              onSearchChange={(value) => {
                setSearch(value)
                setFilters((prev) => ({ ...prev, page: 1 }))
              }}
              rangeError={error}
              search={search}
              to={filters.to}
            />
            <div className="flex items-center gap-3 px-3">
              <UnderlineTabs
                label="Booking status"
                onChange={(status) => change({ status })}
                tabs={tabs}
                value={filters.status}
              />
            </div>
          </>
        }
        label="All bookings"
      >
        {query.isError && !data ? (
          <div
            className="flex flex-wrap items-center gap-3 px-5 py-6"
            role="alert"
          >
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
          <BookingsTable
            emptyMessage={
              active
                ? "No bookings match these filters."
                : "No bookings yet. They appear here as players reserve."
            }
            isLoading={isLoading}
            onOpen={setSelected}
            reservations={data?.reservations ?? []}
            today={today}
          />
        )}
      </TableCard>

      {venue && timezone ? (
        <ManualBookingDialog
          courts={activeCourts}
          defaults={{ date: today }}
          onOpenChange={setAdding}
          open={adding}
          timezone={timezone}
          venueId={venue.id}
        />
      ) : null}
      {venue ? (
        <ReservationReviewDialog
          onClose={() => setSelected(null)}
          reservation={selected}
          venueId={venue.id}
        />
      ) : null}
    </>
  )
}

export { BookingsPage }
