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
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Reservations to review</h2>
        <Button
          disabled={refreshing}
          onClick={() => {
            void submitted.refetch()
            void held.refetch()
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          <RiRefreshLine data-icon="inline-start" />
          {refreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      <Tabs defaultValue="verification">
        <TabsList>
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
      <Empty className="mt-3 border">
        <EmptyHeader>
          <EmptyTitle>All caught up</EmptyTitle>
          <EmptyDescription>{emptyText}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )

  return (
    <ul className="mt-3 space-y-2">
      {rows.map((row) => {
        const first = row.items[0]
        const more = row.items.length - 1
        return (
          <li key={row.reference}>
            <button
              className="hover:bg-muted/60 focus-visible:ring-ring/50 flex w-full flex-col gap-2 rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-3 sm:flex-row sm:items-center sm:justify-between"
              onClick={() => onSelect(row)}
              type="button"
            >
              <span className="min-w-0 space-y-0.5">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{row.reference}</span>
                  {row.needsProof ? (
                    <Badge variant="outline">Needs proof</Badge>
                  ) : null}
                </span>
                <span className="text-muted-foreground block truncate text-sm">
                  {row.player.name ?? row.player.email}
                  {first
                    ? ` · ${first.courtName}, ${formatReservationTime(first.start, row.venue.timezone)}`
                    : ""}
                  {more > 0 ? ` +${more} more` : ""}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-3 text-sm">
                <span className="text-muted-foreground">
                  {proofLabel(row.proof)}
                </span>
                <span className="font-medium tabular-nums">
                  {formatPrice(row.total)}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export { PendingReservations }
