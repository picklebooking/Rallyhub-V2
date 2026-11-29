"use client"

import { useState } from "react"
import { RiRefreshLine } from "@remixicon/react"
import type { ReservationStatus } from "@workspace/shared"

import { Badge } from "@workspace/ui/components/badge"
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
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"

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
import {
  PAGE_SIZE,
  rangeLabel,
  totalPages,
} from "@/lib/venue-admin/bookings-filters"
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

const HEAD = "h-10 px-3 text-xs font-medium text-muted-foreground"
const CELL = "px-3 py-3.5 align-middle"

function whenText(row: AdminReservation, now: Date | null): string {
  const tz = row.venue.timezone
  switch (row.status) {
    case "PAYMENT_SUBMITTED": {
      if (!row.submittedAt) return "—"
      const waited = now
        ? Math.max(0, Math.round((now.getTime() - Date.parse(row.submittedAt)) / 60_000))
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

function PaymentsTable({ venueId }: { venueId: string }) {
  const [status, setStatus] = useState<ReservationStatus>("PAYMENT_SUBMITTED")
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<AdminReservation | null>(null)
  const now = useNow()
  const tab = TABS.find((t) => t.status === status) ?? TABS[0]!

  const list = useVenueBookings(venueId, { status, page, pageSize: PAGE_SIZE })
  // Counts for the two tabs that need action; other tabs are history.
  const verifying = useVenueReservations(venueId, "PAYMENT_SUBMITTED")
  const held = useVenueReservations(venueId, "AWAITING_PAYMENT")
  const counts: Partial<Record<ReservationStatus, number>> = {
    PAYMENT_SUBMITTED: verifying.data?.reservations.length,
    AWAITING_PAYMENT: held.data?.reservations.length,
  }

  const data = list.data
  const rows = data?.reservations ?? []
  const pages = data ? totalPages(data.total, data.pageSize) : 1
  const refreshing = list.isFetching || verifying.isFetching || held.isFetching

  return (
    <section
      aria-labelledby="payments-heading"
      className="rounded-[24px] border border-border bg-card p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className="font-heading text-xl font-semibold tracking-[-0.02em]"
          id="payments-heading"
        >
          Payments
        </h2>
        <Button
          className="min-h-11 rounded-full px-4"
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
      </div>

      <Tabs
        className="mt-4"
        onValueChange={(value) => {
          setStatus(value as ReservationStatus)
          setPage(1)
        }}
        value={status}
      >
        <TabsList className="h-auto flex-wrap bg-surface-soft">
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

      {list.isPending && !data ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      ) : list.isError && !data ? (
        <div className="mt-4 flex flex-wrap items-center gap-3" role="alert">
          <p className="text-sm text-muted-foreground">
            {getApiErrorMessage(list.error, "Couldn’t load payments.")}
          </p>
          <Button
            className="min-h-11 rounded-full"
            onClick={() => void list.refetch()}
            type="button"
            variant="outline"
          >
            Try again
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">{tab.empty}</p>
      ) : (
        <>
          <Table className={cn("mt-4", list.isFetching && "opacity-70")}>
            <TableHeader>
              <TableRow className="border-line-soft hover:bg-transparent">
                <TableHead className={HEAD}>Reference</TableHead>
                <TableHead className={HEAD}>Player</TableHead>
                <TableHead className={HEAD}>Booking</TableHead>
                <TableHead className={HEAD}>Proof</TableHead>
                <TableHead className={HEAD}>{tab.whenHeader}</TableHead>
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
                const actionable =
                  row.status === "PAYMENT_SUBMITTED" ||
                  row.status === "AWAITING_PAYMENT"
                return (
                  <TableRow
                    className="border-line-soft hover:bg-surface-soft"
                    key={row.reference}
                  >
                    <TableCell className={CELL}>
                      <span className="block font-medium">{row.reference}</span>
                      {row.needsProof && actionable ? (
                        <Badge variant="outline">Needs proof</Badge>
                      ) : null}
                    </TableCell>
                    <TableCell className={`${CELL} max-w-44 truncate`}>
                      {row.player.name ?? row.player.email}
                    </TableCell>
                    <TableCell className={CELL}>
                      {first ? (
                        <>
                          <span className="block font-medium">
                            {first.courtName}
                            {more > 0 ? ` +${more} more` : ""}
                          </span>
                          <span className="block text-muted-foreground">
                            {formatReservationTime(first.start, row.venue.timezone)}
                          </span>
                        </>
                      ) : null}
                    </TableCell>
                    <TableCell className={`${CELL} text-muted-foreground`}>
                      {proofLabel(row.proof)}
                    </TableCell>
                    <TableCell className={`${CELL} max-w-56 text-muted-foreground`}>
                      {whenText(row, now)}
                    </TableCell>
                    <TableCell className={`${CELL} text-right font-semibold tabular-nums`}>
                      {formatPrice(row.total)}
                    </TableCell>
                    <TableCell className={`${CELL} text-right`}>
                      <Button
                        className="min-h-11 rounded-full px-5"
                        onClick={() => setSelected(row)}
                        type="button"
                        variant={actionable ? "default" : "outline"}
                      >
                        {actionable ? "Review" : "View"}
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground tabular-nums">
              {data ? rangeLabel(data.total, data.page, data.pageSize) : null}
            </p>
            <div className="flex items-center gap-2">
              <Button
                className="min-h-11 rounded-full px-4"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                type="button"
                variant="outline"
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground tabular-nums">
                Page {page} of {pages}
              </span>
              <Button
                className="min-h-11 rounded-full px-4"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
                type="button"
                variant="outline"
              >
                Next
              </Button>
            </div>
          </div>
        </>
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
