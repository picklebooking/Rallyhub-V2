"use client"

import Link from "next/link"
import type { PlayerReservationSummary } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"
import { useMyReservations } from "@/hooks/reservations/use-my-reservations"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
import { selectMyBookings } from "@/lib/bookings/my-bookings-view"

const STATUS_LABELS: Record<PlayerReservationSummary["status"], string> = {
  AWAITING_PAYMENT: "Awaiting payment",
  PAYMENT_SUBMITTED: "Payment submitted",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
}

function ReservationRow({
  reservation,
}: {
  reservation: PlayerReservationSummary
}) {
  return (
    <li className="py-6 first:pt-0 last:pb-0">
      <article>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-heading text-xl font-semibold">
              <Link
                className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                href={`/venues/${reservation.venue.slug}`}
              >
                {reservation.venue.name}
              </Link>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Reference: <span className="font-mono text-foreground">{reservation.reference}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <span className="inline-flex rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold">
              {STATUS_LABELS[reservation.status]}
            </span>
            <span className="font-semibold tabular-nums">
              {formatPrice(reservation.total)}
            </span>
          </div>
        </div>

        <ul className="mt-4 divide-y divide-border border-y border-border">
          {reservation.items.map((item) => (
            <li
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between"
              key={item.bookingId}
            >
              <span className="font-medium">{item.courtName}</span>
              <span className="text-sm text-muted-foreground">
                {formatReservationTime(item.start, reservation.venue.timezone)}
                {" – "}
                {formatReservationTime(item.end, reservation.venue.timezone)}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-col gap-2 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span className="text-muted-foreground">
            All times in {reservation.venue.timezone}.
          </span>
          <Button
            asChild
            className="min-h-11 self-start rounded-full sm:self-auto"
            variant="outline"
          >
            <Link
              href={`/bookings/confirmed?ref=${encodeURIComponent(reservation.reference)}`}
            >
              View booking
            </Link>
          </Button>
        </div>
      </article>
    </li>
  )
}

function MyBookingsPage() {
  const query = useMyReservations()
  const reservations = selectMyBookings(query.data?.reservations ?? [])

  return (
    <div className="site-theme flex min-h-svh flex-col bg-background font-sans text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1072px] flex-1 px-4 py-10 md:py-14">
        <header className="mb-8 flex flex-col gap-2">
          <h1 className="font-heading text-3xl font-semibold tracking-normal md:text-4xl">
            My bookings
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            Keep your reference handy and check each booking&apos;s latest status.
          </p>
        </header>

        {query.isPending ? (
          <div
            aria-label="Loading your bookings"
            className="space-y-5"
            role="status"
          >
            <span className="sr-only">Loading your bookings…</span>
            {[0, 1, 2].map((row) => (
              <div className="space-y-3 border-b border-border pb-5" key={row}>
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64 max-w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <section className="flex flex-col items-start gap-3" role="alert">
            <p>
              {getApiErrorMessage(query.error, "We couldn’t load your bookings.")}
            </p>
            <Button onClick={() => void query.refetch()} variant="outline">
              Try again
            </Button>
          </section>
        ) : reservations.length === 0 ? (
          <Empty className="min-h-64 border border-dashed">
            <EmptyHeader>
              <EmptyTitle>No current bookings</EmptyTitle>
              <EmptyDescription>
                Reservations waiting for payment, under review, or still upcoming
                will appear here.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild className="min-h-11 rounded-full">
                <Link href="/venues">Find a court</Link>
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {reservations.map((reservation) => (
              <ReservationRow
                key={reservation.reference}
                reservation={reservation}
              />
            ))}
          </ul>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

export { MyBookingsPage }
