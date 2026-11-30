"use client"

import { Check, Image as ImageIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import {
  BTN_SM,
  BTN_SM_BAD,
  BTN_SM_OUTLINE,
} from "@/components/venue-admin/payments/button-styles"
import {
  agoText,
  uploadedAt,
} from "@/components/venue-admin/payments/payments-view"
import { courtLabel } from "@/components/venue-admin/bookings/booking-view"
import type { AdminReservation } from "@/components/venue-admin/reservation-review-dialog"
import {
  AvatarInitials,
  StatusChip,
  TD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from "@/components/venue-admin/ui"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"

const COLUMNS = ["Player", "Booking", "Proof reference", "Amount", "Uploaded"]

type RowActions = {
  now: Date | null
  /** Reference currently being confirmed, if any. */
  confirming: string | null
  onProof: (reservation: AdminReservation) => void
  onReject: (reservation: AdminReservation) => void
  onVerify: (reservation: AdminReservation) => void
  onView: (reservation: AdminReservation) => void
}

function PaymentRow({
  reservation,
  actions,
}: {
  reservation: AdminReservation
  actions: RowActions
}): React.JSX.Element {
  const name = reservation.player.name ?? reservation.player.email
  const first = reservation.items[0]
  const canReview = reservation.status === "PAYMENT_SUBMITTED"
  const reference = reservation.proof.referenceNumber
  return (
    <tr className={TR_CLASS}>
      <td className={TD_CLASS}>
        <div className="flex min-w-0 items-center gap-2.5">
          <AvatarInitials name={name} />
          <div className="min-w-0">
            <b className="block leading-tight font-semibold">{name}</b>
            <span className="text-[12.5px] text-muted-foreground">
              {reservation.reference}
            </span>
          </div>
        </div>
      </td>
      <td className={TD_CLASS}>
        {courtLabel(reservation)}
        {first ? (
          <div className="text-[12.5px] text-muted-foreground">
            {formatReservationTime(first.start, reservation.venue.timezone)}
          </div>
        ) : null}
      </td>
      <td className={TD_CLASS}>
        {reference ? (
          <StatusChip noDot tone="info">
            {reference}
          </StatusChip>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td className={`${TD_CLASS} text-right tabular-nums`}>
        <b className="font-semibold">{formatPrice(reservation.total)}</b>
      </td>
      <td className={`${TD_CLASS} text-muted-foreground`}>
        {agoText(uploadedAt(reservation), actions.now)}
      </td>
      <td className={TD_CLASS}>
        <div className="flex justify-end gap-1.5">
          {canReview ? (
            <>
              <Button
                className={BTN_SM_OUTLINE}
                disabled={!reservation.proof.hasReceipt}
                onClick={() => actions.onProof(reservation)}
                type="button"
                variant="outline"
              >
                <ImageIcon className="size-[15px]" />
                Proof
              </Button>
              <Button
                className={BTN_SM_BAD}
                onClick={() => actions.onReject(reservation)}
                type="button"
                variant="outline"
              >
                Reject
              </Button>
              <Button
                className={BTN_SM}
                isLoading={actions.confirming === reservation.reference}
                onClick={() => actions.onVerify(reservation)}
                type="button"
              >
                <Check className="size-[15px]" />
                Verify
              </Button>
            </>
          ) : (
            <Button
              className={BTN_SM_OUTLINE}
              onClick={() => actions.onView(reservation)}
              type="button"
              variant="outline"
            >
              View
            </Button>
          )}
        </div>
      </td>
    </tr>
  )
}

function PaymentsRows({
  reservations,
  isLoading,
  emptyMessage,
  actions,
}: {
  reservations: AdminReservation[]
  isLoading: boolean
  emptyMessage: string
  actions: RowActions
}): React.JSX.Element {
  return (
    <table className="w-full min-w-[700px] border-collapse">
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th
              className={`${TH_CLASS} ${column === "Amount" ? "text-right" : ""}`}
              key={column}
            >
              {column}
            </th>
          ))}
          <th className={`${TH_CLASS} w-[230px]`}>
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {isLoading ? (
          Array.from({ length: 4 }, (_, i) => (
            <tr className={TR_CLASS} key={i}>
              <td className={TD_CLASS} colSpan={6}>
                <Skeleton className="h-8 w-full" />
              </td>
            </tr>
          ))
        ) : reservations.length === 0 ? (
          <tr>
            <td
              className={`${TD_CLASS} border-b-0 py-10 text-center text-muted-foreground`}
              colSpan={6}
            >
              {emptyMessage}
            </td>
          </tr>
        ) : (
          reservations.map((reservation) => (
            <PaymentRow
              actions={actions}
              key={reservation.id}
              reservation={reservation}
            />
          ))
        )}
      </tbody>
    </table>
  )
}

export { PaymentsRows }
export type { RowActions }
