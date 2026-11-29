"use client"

import { useState } from "react"
import { RiRefreshLine } from "@remixicon/react"
import type { ReservationStatus } from "@workspace/shared"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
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
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"

import {
  ReservationReviewDialog,
  type AdminReservation,
} from "@/components/venue-admin/reservation-review-dialog"
import { useVenueReservations } from "@/hooks/venue-admin/use-venue-admin"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
import { pendingTabs, proofLabel } from "@/lib/venue-admin/review-view"

const STATUS_FILTER: ReservationStatus[] = ["PAYMENT_SUBMITTED", "AWAITING_PAYMENT"]

function PendingReservations({ venueId }: { venueId: string }) {
  // One request per status keeps each tab accurate without client-side paging.
  const submitted = useVenueReservations(venueId, STATUS_FILTER[0])
  const held = useVenueReservations(venueId, STATUS_FILTER[1])
  const [selected, setSelected] = useState<AdminReservation | null>(null)

  const tabs = pendingTabs([
    ...(submitted.data?.reservations ?? []),
    ...(held.data?.reservations ?? []),
  ])
  const refreshing = submitted.isFetching || held.isFetching

  return (
    <section
      aria-labelledby="review-heading"
      className="rounded-[24px] border border-border bg-card p-5 md:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          className="font-heading text-xl font-bold tracking-[-0.02em]"
          id="review-heading"
        >
          Reservations to review
        </h2>
        <Button
          disabled={refreshing}
          onClick={() => {
            void submitted.refetch()
            void held.refetch()
          }}
          className="min-h-11 rounded-full px-4"
          type="button"
          variant="outline"
        >
          <RiRefreshLine data-icon="inline-start" />
          {refreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      <Tabs className="mt-4" defaultValue="verification">
        <TabsList className="h-auto bg-surface-soft">
          <TabsTrigger value="verification">
            Awaiting verification
            <Badge variant="secondary">{tabs.verification.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="held">
            Held, not paid
            <Badge variant="secondary">{tabs.held.length}</Badge>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="verification">
          <ReservationList
            emptyText="Nothing to verify. Payments players report will show up here."
            error={submitted.isError}
            loading={submitted.isPending}
            onSelect={setSelected}
            rows={tabs.verification}
          />
        </TabsContent>
        <TabsContent value="held">
          <ReservationList
            emptyText="No unpaid holds right now."
            error={held.isError}
            loading={held.isPending}
            onSelect={setSelected}
            rows={tabs.held}
          />
        </TabsContent>
      </Tabs>

      <ReservationReviewDialog
        onClose={() => setSelected(null)}
        reservation={selected}
        venueId={venueId}
      />
    </section>
  )
}

function ReservationList({
  rows,
  loading,
  error,
  emptyText,
  onSelect,
}: {
  rows: AdminReservation[]
  loading: boolean
  error: boolean
  emptyText: string
  onSelect: (row: AdminReservation) => void
}) {
  if (loading)
    return (
      <div className="mt-3 space-y-2">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    )
  if (error)
    return (
      <p className="text-destructive mt-3 text-sm" role="alert">
        Couldn&apos;t load reservations. Press Refresh to try again.
      </p>
    )
  if (rows.length === 0)
    return (
      <Empty className="mt-3 rounded-[20px] border border-dashed">
        <EmptyHeader>
          <EmptyTitle>All caught up</EmptyTitle>
          <EmptyDescription>{emptyText}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )

  return (
    <Table className="mt-3">
      <TableHeader>
        <TableRow className="border-line-soft hover:bg-transparent">
          <TableHead className="h-10 px-3 text-xs font-medium text-muted-foreground">Reference</TableHead>
          <TableHead className="h-10 px-3 text-xs font-medium text-muted-foreground">Player</TableHead>
          <TableHead className="h-10 px-3 text-xs font-medium text-muted-foreground">Booking</TableHead>
          <TableHead className="h-10 px-3 text-xs font-medium text-muted-foreground">Proof</TableHead>
          <TableHead className="h-10 px-3 text-right text-xs font-medium text-muted-foreground">Total</TableHead>
          <TableHead className="h-10 px-3">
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
              <TableCell className="px-3 py-3.5 align-middle">
                <span className="block font-medium">{row.reference}</span>
                {row.needsProof ? (
                  <Badge variant="outline">Needs proof</Badge>
                ) : null}
              </TableCell>
              <TableCell className="max-w-44 truncate px-3 py-3.5 align-middle">
                {row.player.name ?? row.player.email}
              </TableCell>
              <TableCell className="px-3 py-3.5 align-middle">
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
              <TableCell className="px-3 py-3.5 align-middle text-muted-foreground">
                {proofLabel(row.proof)}
              </TableCell>
              <TableCell className="px-3 py-3.5 text-right align-middle font-semibold tabular-nums">
                {formatPrice(row.total)}
              </TableCell>
              <TableCell className="px-3 py-3.5 text-right align-middle">
                <Button
                  className="min-h-11 rounded-full px-5"
                  onClick={() => onSelect(row)}
                  type="button"
                  variant="outline"
                >
                  Review
                </Button>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

export { PendingReservations }
