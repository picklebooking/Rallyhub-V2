"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { RiRefreshLine, RiSettings3Line } from "@remixicon/react"
import type { ColumnDef } from "@tanstack/react-table"
import type { ReservationStatus } from "@workspace/shared"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { DataTable } from "@workspace/ui/components/data-table"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"

import {
  ReservationReviewDialog,
  type AdminReservation,
} from "@/components/venue-admin/reservation-review-dialog"
import { useNow } from "@/hooks/venue-admin/use-now"
import { useVenueReservations } from "@/hooks/venue-admin/use-venue-admin"
import { useVenueBookings } from "@/hooks/venue-admin/use-venue-bookings"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
import { rangeLabel } from "@/lib/venue-admin/bookings-filters"
import { formatClock, formatWait } from "@/lib/venue-admin/dashboard-view"
import { proofLabel } from "@/lib/venue-admin/review-view"

type Tab = {
  status: ReservationStatus
  label: string
  whenHeader: string
  empty: string
}

const TABS: Tab[] = [
  {
    status: "PAYMENT_SUBMITTED",
    label: "Awaiting verification",
    whenHeader: "Submitted",
    empty: "Nothing to verify. Payments players report will show up here.",
  },
  {
    status: "AWAITING_PAYMENT",
    label: "Held, not paid",
    whenHeader: "Hold",
    empty: "No unpaid holds right now.",
  },
  {
    status: "CONFIRMED",
    label: "Confirmed",
    whenHeader: "Confirmed",
    empty: "No confirmed payments yet.",
  },
  {
    status: "CANCELLED",
    label: "Cancelled",
    whenHeader: "Reason",
    empty: "No cancelled reservations.",
  },
  {
    status: "EXPIRED",
    label: "Expired",
    whenHeader: "Hold",
    empty: "No expired holds.",
  },
]

const PAGE_SIZES = [10, 25, 50, 100]
const WRAP = "whitespace-normal"

function whenText(row: AdminReservation, now: Date | null): string {
  const tz = row.venue.timezone
  switch (row.status) {
    case "PAYMENT_SUBMITTED": {
      if (!row.submittedAt) return "—"
      const waited = now
        ? Math.max(
            0,
            Math.round((now.getTime() - Date.parse(row.submittedAt)) / 60_000)
          )
        : null
      return waited === null
        ? formatReservationTime(row.submittedAt, tz)
        : `${formatReservationTime(row.submittedAt, tz)} · waiting ${formatWait(waited)}`
    }
    case "AWAITING_PAYMENT":
      return row.holdExpiresAt
        ? `Held until ${formatClock(row.holdExpiresAt, tz)}`
        : "Held"
    case "CONFIRMED":
      return row.confirmedAt
        ? formatReservationTime(row.confirmedAt, tz)
        : "Confirmed"
    case "CANCELLED":
      return row.rejectionReason ?? "Cancelled"
    default:
      return "Hold ended"
  }
}

function PaymentsTable({
  settingsHref,
  venueId,
}: {
  settingsHref: string
  venueId: string
}) {
  const [status, setStatus] = useState<ReservationStatus>("PAYMENT_SUBMITTED")
  const [pageIndex, setPageIndex] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const [selected, setSelected] = useState<AdminReservation | null>(null)
  const now = useNow()
  const tab = TABS.find((t) => t.status === status) ?? TABS[0]!

  const list = useVenueBookings(venueId, {
    status,
    page: pageIndex + 1,
    pageSize,
  })
  // Counts for the two tabs that need action; the rest are history.
  const verifying = useVenueReservations(venueId, "PAYMENT_SUBMITTED")
  const held = useVenueReservations(venueId, "AWAITING_PAYMENT")
  const counts: Partial<Record<ReservationStatus, number>> = {
    PAYMENT_SUBMITTED: verifying.data?.reservations.length,
    AWAITING_PAYMENT: held.data?.reservations.length,
  }
  const data = list.data
  const refreshing = list.isFetching || verifying.isFetching || held.isFetching

  const columns = useMemo<ColumnDef<AdminReservation>[]>(
    () => [
      {
        id: "reference",
        header: "Reference",
        cell: ({ row }) => (
          <div>
            <span className="block font-medium">{row.original.reference}</span>
            {row.original.needsProof &&
            (row.original.status === "PAYMENT_SUBMITTED" ||
              row.original.status === "AWAITING_PAYMENT") ? (
              <Badge variant="outline">Needs proof</Badge>
            ) : null}
          </div>
        ),
      },
      {
        id: "player",
        header: "Player",
        cell: ({ row }) => (
          <div className={`${WRAP} min-w-32`}>
            {row.original.player.name ?? row.original.player.email}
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
        id: "proof",
        header: "Proof",
        cell: ({ row }) => (
          <div className={`${WRAP} min-w-32 text-muted-foreground`}>
            {proofLabel(row.original.proof)}
          </div>
        ),
      },
      {
        id: "when",
        header: tab.whenHeader,
        cell: ({ row }) => (
          <div className={`${WRAP} min-w-40 text-muted-foreground`}>
            {whenText(row.original, now)}
          </div>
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
    [tab.whenHeader, now]
  )

  return (
    <section aria-labelledby="payments-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className="font-heading text-xl font-semibold tracking-[-0.01em]"
          id="payments-heading"
        >
          Payments
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            disabled={refreshing}
            onClick={() => {
              void list.refetch()
              void verifying.refetch()
              void held.refetch()
            }}
            type="button"
            variant="outline"
          >
            <RiRefreshLine data-icon="inline-start" />
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
          <Button asChild variant="outline">
            <Link href={settingsHref}>
              <RiSettings3Line data-icon="inline-start" />
              Payment settings
            </Link>
          </Button>
        </div>
      </div>

      {list.isPending && !data ? (
        <div className="space-y-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : list.isError && !data ? (
        <div className="flex flex-wrap items-center gap-3" role="alert">
          <p className="text-sm text-muted-foreground">
            {getApiErrorMessage(list.error, "Couldn’t load payments.")}
          </p>
          <Button
            onClick={() => void list.refetch()}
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
          isFetching={list.isFetching}
          manualPagination={{
            pageIndex,
            pageSize,
            rowCount: data?.total ?? 0,
            onPaginationChange: (next) => {
              setPageIndex(next.pageSize === pageSize ? next.pageIndex : 0)
              setPageSize(next.pageSize)
            },
          }}
          noResultsMessage={tab.empty}
          pageSizeOptions={PAGE_SIZES}
          popoverClassName="site-theme font-workspace"
          summary={
            data ? rangeLabel(data.total, data.page, data.pageSize) : null
          }
          toolbar={
            <Tabs
              onValueChange={(value) => {
                setStatus(value as ReservationStatus)
                setPageIndex(0)
              }}
              value={status}
            >
              <TabsList className="h-auto flex-wrap">
                {TABS.map((t) => (
                  <TabsTrigger key={t.status} value={t.status}>
                    {t.label}
                    {counts[t.status] !== undefined ? (
                      <Badge variant="secondary">{counts[t.status]}</Badge>
                    ) : null}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          }
        />
      )}

      <ReservationReviewDialog
        onClose={() => setSelected(null)}
        reservation={selected}
        venueId={venueId}
      />
    </section>
  )
}

export { PaymentsTable }
