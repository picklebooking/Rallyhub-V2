"use client"

import { useState } from "react"
import { Check } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { BookingsPager } from "@/components/venue-admin/bookings/bookings-pager"
import { BTN_SM } from "@/components/venue-admin/payments/button-styles"
import {
  PaymentsRows,
  type RowActions,
} from "@/components/venue-admin/payments/payments-rows"
import {
  TAB_EMPTY,
  TAB_STATUS,
  type PaymentsTab,
} from "@/components/venue-admin/payments/payments-view"
import {
  ReservationReviewDialog,
  type AdminReservation,
} from "@/components/venue-admin/reservation-review-dialog"
import {
  ComingSoonBadge,
  PaginationBar,
  TableCard,
  UnderlineTabs,
  type UnderlineTab,
} from "@/components/venue-admin/ui"
import { useNow } from "@/hooks/venue-admin/use-now"
import {
  useOpenReceipt,
  useResolveReservation,
} from "@/hooks/venue-admin/use-venue-admin"
import { useVenueBookings } from "@/hooks/venue-admin/use-venue-bookings"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { rangeLabel, totalPages } from "@/lib/venue-admin/bookings-filters"

const PAGE_SIZE = 25
type Review = { reservation: AdminReservation; rejecting: boolean }

/** One request per tab: page 1 of one row, only for its `total`. */
function useTabTotal(venueId: string, tab: PaymentsTab): number | undefined {
  return useVenueBookings(venueId, {
    ...(TAB_STATUS[tab] ? { status: TAB_STATUS[tab] } : {}),
    page: 1,
    pageSize: 1,
  }).data?.total
}

function PaymentsListCard({ venueId }: { venueId: string }): React.JSX.Element {
  const [tab, setTab] = useState<PaymentsTab>("needs-review")
  const [page, setPage] = useState(1)
  const [review, setReview] = useState<Review | null>(null)
  const now = useNow()
  const resolve = useResolveReservation(venueId)
  const receipt = useOpenReceipt()

  const status = TAB_STATUS[tab]
  const query = useVenueBookings(venueId, {
    ...(status ? { status } : {}),
    page,
    pageSize: PAGE_SIZE,
  })
  const data = query.data
  const counts = {
    "needs-review": useTabTotal(venueId, "needs-review"),
    verified: useTabTotal(venueId, "verified"),
    all: useTabTotal(venueId, "all"),
  }

  const tabs: UnderlineTab<PaymentsTab | "rejected">[] = [
    { value: "needs-review", label: "Needs review", count: counts["needs-review"] },
    { value: "verified", label: "Verified", count: counts.verified },
    { value: "rejected", label: "Rejected", disabled: true, addon: <ComingSoonBadge /> },
    { value: "all", label: "All", count: counts.all },
  ]

  const actions: RowActions = {
    now,
    confirming:
      resolve.isPending && resolve.variables?.action === "confirm"
        ? resolve.variables.reference
        : null,
    onProof: (row) => receipt.mutate(row.reference),
    onReject: (reservation) => setReview({ reservation, rejecting: true }),
    onVerify: (row) =>
      resolve.mutate({ reference: row.reference, action: "confirm" }),
    onView: (reservation) => setReview({ reservation, rejecting: false }),
  }

  const needsReview = tab === "needs-review"
  const total = data?.total ?? 0

  return (
    <>
      <TableCard
        footer={
          data ? (
            <PaginationBar
              summary={
                needsReview && total > 0
                  ? `${total} ${total === 1 ? "proof needs" : "proofs need"} review`
                  : total === 0
                    ? "0 payments"
                    : `Showing ${rangeLabel(total, data.page, data.pageSize)} payments`
              }
            >
              {needsReview && total > 0 ? (
                <Button
                  aria-disabled="true"
                  className={BTN_SM}
                  disabled
                  type="button"
                >
                  <Check className="size-[15px]" />
                  Verify all {total}
                  <ComingSoonBadge />
                </Button>
              ) : null}
              <BookingsPager
                onPage={setPage}
                page={data.page}
                pages={totalPages(total, PAGE_SIZE)}
              />
            </PaginationBar>
          ) : null
        }
        header={
          <div className="px-3">
            <UnderlineTabs
              label="Payment proofs"
              onChange={(value) => {
                if (value === "rejected") return
                setTab(value)
                setPage(1)
              }}
              tabs={tabs}
              value={tab}
            />
          </div>
        }
        label="Payment proofs"
      >
        {query.isError && !data ? (
          <div
            className="flex flex-wrap items-center gap-3 px-5 py-6"
            role="alert"
          >
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(query.error, "Couldn’t load payments.")}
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
          <PaymentsRows
            actions={actions}
            emptyMessage={TAB_EMPTY[tab]}
            isLoading={query.isPending && !data}
            reservations={data?.reservations ?? []}
          />
        )}
      </TableCard>

      <ReservationReviewDialog
        onClose={() => setReview(null)}
        reservation={review?.reservation ?? null}
        startRejecting={review?.rejecting ?? false}
        venueId={venueId}
      />
    </>
  )
}

export { PaymentsListCard }
