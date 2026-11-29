"use client"

import { useState } from "react"
import Link from "next/link"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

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
      className="rounded-3xl border border-border bg-card p-5 md:p-6"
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
        <ul className="mt-2 divide-y divide-line-soft">
          {shown.map((row) => {
            const first = row.items[0]
            const more = row.items.length - 1
            const name = row.player.name ?? row.player.email
            const waited = minutesSince(row.submittedAt, now)
            return (
              <li
                className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4"
                key={row.reference}
              >
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-soft text-sm font-semibold text-blue-soft-foreground"
                >
                  {initials(name)}
                </span>
                <div className="min-w-0 flex-1 basis-60">
                  <p className="truncate text-[15px] font-semibold">
                    {name}
                    {first ? (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        · {first.courtName}
                        {more > 0 ? ` +${more} more` : ""}
                      </span>
                    ) : null}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {first
                      ? `${formatReservationTime(first.start, row.venue.timezone)} · `
                      : ""}
                    {formatPrice(row.total)} · {proofLabel(row.proof)}
                    {waited !== null ? ` · waiting ${formatWait(waited)}` : ""}
                  </p>
                </div>
                <Button
                  className="min-h-11 rounded-full px-5"
                  onClick={() => setSelected(row)}
                  type="button"
                >
                  Review
                </Button>
              </li>
            )
          })}
        </ul>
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
