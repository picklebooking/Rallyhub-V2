"use client"

import Link from "next/link"

import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import { useNow } from "@/hooks/venue-admin/use-now"
import {
  usePaymentSettings,
  useVenueReservations,
} from "@/hooks/venue-admin/use-venue-admin"
import { formatWait } from "@/lib/venue-admin/dashboard-view"

const CELL = "flex flex-col gap-1.5 px-5 py-5 md:px-6"
const LABEL = "text-sm font-medium text-muted-foreground"
const VALUE =
  "font-heading text-[clamp(26px,2.6vw,32px)] leading-none font-semibold tracking-[-0.02em] tabular-nums"

function ValueSkeleton() {
  return (
    <Skeleton
      aria-label="Loading"
      className="h-8 w-12 rounded-lg"
      role="status"
    />
  )
}

function PaymentsSummary({
  ratesHref,
  venueId,
}: {
  ratesHref: string
  venueId: string
}) {
  const submitted = useVenueReservations(venueId, "PAYMENT_SUBMITTED")
  const held = useVenueReservations(venueId, "AWAITING_PAYMENT")
  const settings = usePaymentSettings(venueId)
  const now = useNow()

  const verifying = submitted.data?.reservations ?? []
  const oldest = verifying.reduce<number | null>((min, row) => {
    const at = row.submittedAt ? Date.parse(row.submittedAt) : NaN
    return Number.isFinite(at) && (min === null || at < min) ? at : min
  }, null)
  const waiting =
    oldest !== null && now
      ? Math.max(0, Math.round((now.getTime() - oldest) / 60_000))
      : null

  const missing = [
    settings.data && !settings.data.hasQr ? "a QR code" : null,
    settings.data && !settings.data.hourlyRate ? "an hourly rate" : null,
  ].filter(Boolean)
  const bookingOn = settings.data ? missing.length === 0 : null

  return (
    <section
      aria-label="Payments at a glance"
      className="grid overflow-hidden rounded-[24px] border border-border bg-card md:grid-cols-3 [&>*]:border-b [&>*]:border-line-soft md:[&>*]:border-b-0 md:[&>*+*]:border-l"
    >
      <div className={cn(CELL, verifying.length > 0 && "bg-ball/20")}>
        <span className={LABEL}>Awaiting verification</span>
        <span className={VALUE}>
          {submitted.isPending ? <ValueSkeleton /> : verifying.length}
        </span>
        <span className="text-sm text-muted-foreground">
          {verifying.length === 0
            ? "Nothing waiting"
            : waiting === null
              ? "Players say they have paid"
              : `Oldest waiting ${formatWait(waiting)}`}
        </span>
      </div>
      <div className={CELL}>
        <span className={LABEL}>Held, not paid</span>
        <span className={VALUE}>
          {held.isPending ? (
            <ValueSkeleton />
          ) : (
            (held.data?.reservations.length ?? 0)
          )}
        </span>
        <span className="text-sm text-muted-foreground">
          Slots held for 30 minutes while players pay
        </span>
      </div>
      <div className={CELL}>
        <span className={LABEL}>Online booking</span>
        <span className={VALUE}>
          {bookingOn === null ? <ValueSkeleton /> : bookingOn ? "On" : "Off"}
        </span>
        <span className="text-sm text-muted-foreground">
          {bookingOn === null ? (
            "Checking your setup"
          ) : bookingOn ? (
            "Players can reserve and pay by QR"
          ) : (
            <>
              Add {missing.join(" and ")}.{" "}
              <Link
                className="font-medium text-primary underline-offset-4 hover:underline"
                href={ratesHref}
              >
                Open Rates and hours
              </Link>
            </>
          )}
        </span>
      </div>
    </section>
  )
}

export { PaymentsSummary }
