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
import { cn } from "@workspace/ui/lib/utils"

import {
  DIALOG_BTN,
  DIALOG_BTN_DANGER,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FIELD,
  DIALOG_FOOTER,
  DIALOG_SECTION_LABEL,
} from "@/components/venue-admin/ui/dialog-styles"

import {
  useOpenReceipt,
  useResolveReservation,
} from "@/hooks/venue-admin/use-venue-admin"
import { ReservationApiError } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
import { STATUS_LABELS } from "@/lib/venue-admin/bookings-filters"
import { StatusChip } from "@/components/venue-admin/ui"
import {
  manualPaymentChip,
  playerDisplayName,
} from "@/lib/venue-admin/manual-booking-view"
import { isSlotTakenError, proofLabel } from "@/lib/venue-admin/review-view"

type AdminReservation = ListVenueReservationsResponse["reservations"][number]

const REASON_MAX = 300

/** Footer band: bleeds to the dialog edges (DialogContent has p-7) with a top rule. */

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
      <DialogContent className={DIALOG_CONTENT}>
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
  const isManual = reservation.source === "MANUAL"
  const manualPayment = manualPaymentChip(
    reservation.isPaid,
    reservation.isVenueHosted
  )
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
          {playerDisplayName(reservation.player)}
          {reservation.player.name && reservation.player.email
            ? ` · ${reservation.player.email}`
            : ""}
          {isManual && reservation.guestPhone ? (
            <>
              {" · "}
              <a
                className="underline underline-offset-2"
                href={`tel:${reservation.guestPhone}`}
              >
                {reservation.guestPhone}
              </a>
            </>
          ) : null}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-6 text-[13px]">
        <section aria-label="Booked slots" className="flex flex-col gap-3">
          <h3 className={DIALOG_SECTION_LABEL}>
            {reservation.equipment.length ? "Slots and equipment" : "Slots"}
          </h3>
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <ul className="divide-y divide-border">
              {reservation.items.map((item) => (
                <li
                  className="flex items-center justify-between gap-3 px-4 py-3"
                  key={item.bookingId}
                >
                  <span className="min-w-0">
                    <span className="block font-medium text-foreground">
                      {item.courtName}
                    </span>
                    <span className="block text-muted-foreground">
                      {formatReservationTime(item.start, timezone)} ·{" "}
                      {item.durationHours} hr
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatPrice(item.price)}
                  </span>
                </li>
              ))}
              {reservation.equipment.map((line) => (
                <li
                  className="flex items-center justify-between gap-3 px-4 py-3"
                  key={line.equipmentId}
                >
                  <span className="min-w-0">
                    <span className="block font-medium break-words text-foreground">
                      {line.name}
                    </span>
                    <span className="block text-muted-foreground">
                      Equipment to prepare · {line.quantity} ×{" "}
                      {formatPrice(line.unitPrice)}
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatPrice(line.subtotal)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="flex items-center justify-between gap-3 border-t border-border bg-tray px-4 py-3">
              <span className="text-muted-foreground">
                {isManual ? "Total" : "Total to match in your account"}
              </span>
              <span className="text-sm font-semibold tabular-nums">
                {formatPrice(reservation.total)}
              </span>
            </p>
          </div>
        </section>

        {isManual ? (
          <section aria-label="Payment" className="flex flex-col gap-3">
            <h3 className={DIALOG_SECTION_LABEL}>Payment</h3>
            <p>
              <StatusChip tone={manualPayment.tone}>
                {manualPayment.label}
              </StatusChip>
              <span className="ml-2 text-muted-foreground">
                Added by the venue, so there is no payment proof.
              </span>
            </p>
          </section>
        ) : (
          <section aria-label="Payment proof" className="flex flex-col gap-3">
            <h3 className={DIALOG_SECTION_LABEL}>Proof from the player</h3>
            <p
              className={
                reservation.needsProof ? "text-muted-foreground" : undefined
              }
            >
              {proofLabel(reservation.proof)}
            </p>
            {reservation.proof.hasReceipt ? (
              <Button
                className={cn(DIALOG_BTN_OUTLINE, "self-start")}
                isLoading={receipt.isPending}
                onClick={() => receipt.mutate(reservation.reference)}
                type="button"
                variant="outline"
              >
                <ExternalLinkIcon data-icon="inline-start" />
                {receipt.isPending ? "Opening…" : "View receipt"}
              </Button>
            ) : null}
          </section>
        )}

        {held ? (
          <Alert className="rounded-lg border-warn/30 bg-warn-soft text-warn *:data-[slot=alert-description]:text-warn">
            <AlertDescription>
              The player hasn&apos;t tapped &quot;I&apos;ve paid&quot; yet. Only
              confirm this if you were paid another way, for example in cash.
            </AlertDescription>
          </Alert>
        ) : null}

        {slotTaken ? (
          <Alert
            className="rounded-lg border-bad/30 bg-bad-soft text-bad *:data-[slot=alert-description]:text-bad"
            variant="destructive"
          >
            <AlertDescription>
              Another booking now overlaps this slot, so it can&apos;t be
              confirmed. Reject it and contact the player about a refund.
            </AlertDescription>
          </Alert>
        ) : null}

        {rejecting ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <label className="font-medium" htmlFor="reject-reason">
                Reason (the player will see this)
              </label>
              <span
                aria-hidden="true"
                className="text-xs text-muted-foreground tabular-nums"
              >
                {reason.length}/{REASON_MAX}
              </span>
            </div>
            <Textarea
              aria-describedby="reject-reason-hint"
              className={cn(DIALOG_FIELD, "min-h-24 text-[13px]")}
              id="reject-reason"
              maxLength={REASON_MAX}
              onChange={(event) => setReason(event.target.value)}
              placeholder="For example: payment not received"
              value={reason}
            />
            <p
              className="text-xs text-muted-foreground"
              id="reject-reason-hint"
            >
              Optional. Shown to the player with the rejection.
            </p>
          </div>
        ) : null}
      </div>

      {canResolve ? (
        <DialogFooter className={cn(DIALOG_FOOTER, "sm:justify-between")}>
          {rejecting ? (
            <>
              <Button
                disabled={resolve.isPending}
                className={DIALOG_BTN}
                onClick={() => setRejecting(false)}
                type="button"
                variant="ghost"
              >
                Back
              </Button>
              <Button
                className={cn(DIALOG_BTN_DANGER, "hover:border-transparent")}
                isLoading={resolve.isPending}
                onClick={() => run("reject")}
                type="button"
              >
                <XIcon data-icon="inline-start" />
                {resolve.isPending ? "Rejecting…" : "Reject reservation"}
              </Button>
            </>
          ) : (
            <>
              <Button
                disabled={resolve.isPending}
                className={DIALOG_BTN_OUTLINE}
                onClick={() => setRejecting(true)}
                type="button"
                variant="outline"
              >
                Reject
              </Button>
              <Button
                className={DIALOG_BTN}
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
