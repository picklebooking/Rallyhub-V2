"use client"

import { useState } from "react"
import { CheckIcon, ExternalLinkIcon, XIcon } from "lucide-react"
import type { ListVenueReservationsResponse } from "@workspace/shared"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Textarea } from "@workspace/ui/components/textarea"

import {
  useOpenReceipt,
  useResolveReservation,
} from "@/hooks/venue-admin/use-venue-admin"
import { ReservationApiError } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
import { STATUS_LABELS } from "@/lib/venue-admin/bookings-filters"
import { isSlotTakenError, proofLabel } from "@/lib/venue-admin/review-view"

type AdminReservation = ListVenueReservationsResponse["reservations"][number]

function ReservationReviewDialog({
  venueId,
  reservation,
  onClose,
  startRejecting = false,
}: {
  venueId: string
  reservation: AdminReservation | null
  onClose: () => void
  /** Open straight on the reject form (used by the Payments Reject button). */
  startRejecting?: boolean
}) {
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      open={reservation !== null}
    >
      <DialogContent className="site-theme font-workspace max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        {reservation ? (
          // Remount per reservation so the reject form and errors start clean.
          <ReviewBody
            key={reservation.reference}
            onClose={onClose}
            reservation={reservation}
            startRejecting={startRejecting}
            venueId={venueId}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ReviewBody({
  venueId,
  reservation,
  onClose,
  startRejecting,
}: {
  venueId: string
  reservation: AdminReservation
  onClose: () => void
  startRejecting: boolean
}) {
  const resolve = useResolveReservation(venueId)
  const receipt = useOpenReceipt()
  const [rejecting, setRejecting] = useState(startRejecting)
  const [reason, setReason] = useState("")

  const timezone = reservation.venue.timezone
  const held = reservation.status === "AWAITING_PAYMENT"
  const canResolve = reservation.status === "PAYMENT_SUBMITTED" || held
  const slotTaken =
    resolve.error instanceof ReservationApiError &&
    isSlotTakenError(resolve.error.code)

  function run(action: "confirm" | "reject") {
    resolve.mutate(
      {
        reference: reservation.reference,
        action,
        reason: action === "reject" ? reason.trim() || undefined : undefined,
      },
      { onSuccess: onClose }
    )
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          {reservation.reference}
          <Badge variant={held ? "outline" : "secondary"}>
            {held ? "Not marked paid" : STATUS_LABELS[reservation.status]}
          </Badge>
        </DialogTitle>
        <DialogDescription>
          {reservation.player.name ?? reservation.player.email}
          {reservation.player.name ? ` · ${reservation.player.email}` : ""}
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 text-sm">
        <section aria-label="Booked slots">
          <h3 className="mb-1.5 font-medium">Slots</h3>
          <ul className="divide-y divide-border rounded-lg border">
            {reservation.items.map((item) => (
              <li
                className="flex items-center justify-between gap-3 px-3 py-2"
                key={item.bookingId}
              >
                <span className="min-w-0">
                  <span className="block font-medium">{item.courtName}</span>
                  <span className="block text-muted-foreground">
                    {formatReservationTime(item.start, timezone)} ·{" "}
                    {item.durationHours} hr
                  </span>
                </span>
                <span className="tabular-nums">{formatPrice(item.price)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex justify-between font-medium">
            <span>Total to match in your account</span>
            <span className="tabular-nums">
              {formatPrice(reservation.total)}
            </span>
          </p>
        </section>

        <section aria-label="Payment proof">
          <h3 className="mb-1.5 font-medium">Proof from the player</h3>
          <p className={reservation.needsProof ? "text-muted-foreground" : ""}>
            {proofLabel(reservation.proof)}
          </p>
          {reservation.proof.hasReceipt ? (
            <Button
              className="mt-2"
              isLoading={receipt.isPending}
              onClick={() => receipt.mutate(reservation.reference)}
              size="sm"
              type="button"
              variant="outline"
            >
              <ExternalLinkIcon data-icon="inline-start" />
              {receipt.isPending ? "Opening…" : "View receipt"}
            </Button>
          ) : null}
        </section>

        {held ? (
          <Alert>
            <AlertDescription>
              The player hasn&apos;t tapped &quot;I&apos;ve paid&quot; yet. Only
              confirm this if you were paid another way, for example in cash.
            </AlertDescription>
          </Alert>
        ) : null}

        {slotTaken ? (
          <Alert variant="destructive">
            <AlertDescription>
              Another booking now overlaps this slot, so it can&apos;t be
              confirmed. Reject it and contact the player about a refund.
            </AlertDescription>
          </Alert>
        ) : null}

        {rejecting ? (
          <div className="space-y-2">
            <label className="font-medium" htmlFor="reject-reason">
              Reason (the player will see this)
            </label>
            <Textarea
              id="reject-reason"
              maxLength={300}
              onChange={(event) => setReason(event.target.value)}
              placeholder="For example: payment not received"
              value={reason}
            />
          </div>
        ) : null}
      </div>

      {canResolve ? (
        <DialogFooter className="gap-2 sm:justify-between">
          {rejecting ? (
            <>
              <Button
                disabled={resolve.isPending}
                onClick={() => setRejecting(false)}
                type="button"
                variant="ghost"
              >
                Back
              </Button>
              <Button
                isLoading={resolve.isPending}
                onClick={() => run("reject")}
                type="button"
                variant="destructive"
              >
                <XIcon data-icon="inline-start" />
                {resolve.isPending ? "Rejecting…" : "Reject reservation"}
              </Button>
            </>
          ) : (
            <>
              <Button
                disabled={resolve.isPending}
                onClick={() => setRejecting(true)}
                type="button"
                variant="outline"
              >
                Reject
              </Button>
              <Button
                disabled={slotTaken}
                isLoading={resolve.isPending}
                onClick={() => run("confirm")}
                type="button"
              >
                <CheckIcon data-icon="inline-start" />
                {resolve.isPending
                  ? "Confirming…"
                  : held
                    ? "Confirm anyway"
                    : "Confirm payment"}
              </Button>
            </>
          )}
        </DialogFooter>
      ) : null}
    </>
  )
}

export { ReservationReviewDialog }
export type { AdminReservation }
