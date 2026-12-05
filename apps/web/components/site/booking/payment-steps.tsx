"use client"
import { useState } from "react"
import Image from "next/image"
import type { ReservationResponse } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import {
  PAYMENT_STEPS,
  formatHoldDeadline,
} from "@/lib/booking/reservation-view"
import { VenueContact } from "./reservation-status-banner"
function PaymentSteps({
  reservation,
  onRefresh,
  refreshing,
}: {
  reservation: ReservationResponse
  onRefresh: () => Promise<unknown>
  refreshing: boolean
}) {
  const [failed, setFailed] = useState(false)
  async function retryQr() {
    await onRefresh()
    setFailed(false)
  }
  return (
    <section className="flex flex-col gap-5">
      <ol className="flex flex-col gap-3">
        {PAYMENT_STEPS.map((step, index) => (
          <li
            className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3.5 font-semibold"
            key={step}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ball text-sm font-bold text-ball-foreground">
              {index + 1}
            </span>
            <span>{step.replace(/^\d+\.\s*/, "")}</span>
          </li>
        ))}
      </ol>
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-start sm:gap-6">
        <div className="flex min-h-60 w-full max-w-72 shrink-0 flex-col items-center justify-center gap-3 self-center rounded-[28px] border border-border bg-background p-4 sm:w-72 sm:self-start">
          {reservation.qrUrl && !failed ? (
            <Image
              alt={`Payment QR for ${reservation.venue.name}`}
              className="bg-hero-foreground object-contain"
              height={240}
              width={240}
              onError={() => setFailed(true)}
              src={reservation.qrUrl}
              unoptimized
            />
          ) : (
            <>
              <p className="text-center text-sm text-muted-foreground">
                QR image couldn&apos;t be loaded. Contact the venue for payment
                instructions.
              </p>
              <Button
                disabled={refreshing}
                onClick={() => void retryQr()}
                variant="outline"
              >
                Try QR again
              </Button>
            </>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <p className="max-w-prose text-sm font-semibold">
            Your slot is held until{" "}
            {reservation.holdExpiresAt
              ? formatHoldDeadline(
                  reservation.holdExpiresAt,
                  reservation.venue.timezone
                )
              : "the hold ends"}{" "}
            ({reservation.venue.timezone}). After you pay, tap &apos;I&apos;ve
            paid&apos; to keep it.
          </p>
          <VenueContact venue={reservation.venue} />
        </div>
      </div>
    </section>
  )
}
export { PaymentSteps }
