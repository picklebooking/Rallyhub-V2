"use client"

import { useState } from "react"
import Link from "next/link"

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
  ReservationReviewDialog,
  type AdminReservation,
} from "@/components/venue-admin/reservation-review-dialog"
import { useVenueReservations } from "@/hooks/venue-admin/use-venue-admin"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
import { formatWait } from "@/lib/venue-admin/dashboard-view"
import { proofLabel } from "@/lib/venue-admin/review-view"

const SHOWN = 5
const HEAD = "h-10 px-3 text-xs font-medium text-muted-foreground"
const CELL = "px-3 py-3.5 align-middle"

function initials(name: string): string {
  return (
    name
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("") || "?"
  )
}

function minutesSince(iso: string | null, now: Date | null): number | null {
  if (!iso || !now) return null
  return Math.max(0, Math.round((now.getTime() - Date.parse(iso)) / 60_000))
}

function PaymentsQueue({
  now,
  paymentsHref,
  venueId,
}: {
  now: Date | null
  paymentsHref: string
  venueId: string
}) {
  const query = useVenueReservations(venueId, "PAYMENT_SUBMITTED")
  const [selected, setSelected] = useState<AdminReservation | null>(null)
  const rows = query.data?.reservations ?? []
  const shown = rows.slice(0, SHOWN)

  return (
    <section
      aria-labelledby="queue-heading"
      className="rounded-[24px] border border-border bg-card p-5 md:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          className="font-heading text-xl font-semibold tracking-[-0.02em]"
          id="queue-heading"
        >
          Payments to verify
        </h2>
        <Link
          className="rounded-md text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          href={paymentsHref}
        >
          {rows.length > SHOWN ? `See all ${rows.length}` : "Open payments"}
        </Link>
      </div>

      {query.isPending ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-14 w-full rounded-2xl" />
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      ) : query.isError ? (
        <div className="mt-4 flex flex-wrap items-center gap-3" role="alert">
          <p className="text-sm text-muted-foreground">
            Couldn&apos;t load payments to verify.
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
      ) : shown.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Nothing to verify. Payments players report will show up here.
        </p>
      ) : (
        <Table className="mt-3">
          <TableHeader>
            <TableRow className="border-line-soft hover:bg-transparent">
              <TableHead className={HEAD}>Player</TableHead>
              <TableHead className={HEAD}>Booking</TableHead>
              <TableHead className={`${HEAD} text-right`}>Amount</TableHead>
              <TableHead className={HEAD}>Proof</TableHead>
              <TableHead className={HEAD}>Waiting</TableHead>
              <TableHead className={HEAD}>
                <span className="sr-only">Action</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((row) => {
              const first = row.items[0]
              const more = row.items.length - 1
              const name = row.player.name ?? row.player.email
              const waited = minutesSince(row.submittedAt, now)
              return (
                <TableRow
                  className="border-line-soft hover:bg-surface-soft"
                  key={row.reference}
                >
                  <TableCell className={CELL}>
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-soft text-xs font-semibold text-blue-soft-foreground"
                      >
                        {initials(name)}
                      </span>
                      <span className="max-w-44 truncate font-semibold">
                        {name}
                      </span>
                    </div>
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
                  <TableCell className={`${CELL} text-right font-semibold tabular-nums`}>
                    {formatPrice(row.total)}
                  </TableCell>
                  <TableCell className={`${CELL} text-muted-foreground`}>
                    {proofLabel(row.proof)}
                  </TableCell>
                  <TableCell className={`${CELL} text-muted-foreground tabular-nums`}>
                    {waited !== null ? formatWait(waited) : "—"}
                  </TableCell>
                  <TableCell className={`${CELL} text-right`}>
                    <Button
                      className="min-h-11 rounded-full px-5"
                      onClick={() => setSelected(row)}
                      type="button"
                    >
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}

      <ReservationReviewDialog
        onClose={() => setSelected(null)}
        reservation={selected}
        venueId={venueId}
      />
    </section>
  )
}

export { PaymentsQueue }
