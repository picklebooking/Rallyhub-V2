"use client"

import Link from "next/link"
import { ArrowUpRightIcon, ClockIcon } from "lucide-react"
import type { PlayerReservationSummary } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"
import { useMyReservations } from "@/hooks/reservations/use-my-reservations"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"
import { formatHoldUntil } from "@/lib/booking/reservation-view"
import { selectMyBookings } from "@/lib/bookings/my-bookings-view"

type Status = PlayerReservationSummary["status"]

const STATUS: Record<Status, { label: string; className: string }> = {
  AWAITING_PAYMENT: {
    label: "Awaiting payment",
    className: "bg-ball text-ball-foreground",
  },
  PAYMENT_SUBMITTED: {
    label: "Payment submitted",
    className: "bg-blue-soft text-blue-soft-foreground",
  },
  CONFIRMED: {
    label: "Confirmed",
    className: "bg-success-soft text-success-soft-foreground",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground",
  },
  EXPIRED: { label: "Expired", className: "bg-muted text-muted-foreground" },
}

function zoned(
  iso: string,
  timezone: string,
  options: Intl.DateTimeFormatOptions
): string {
  try {
    return new Intl.DateTimeFormat("en-PH", { ...options, timeZone: timezone }).format(
      new Date(iso)
    )
  } catch {
    return ""
  }
}

function timeRange(start: string, end: string, timezone: string): string {
  const time = { hour: "numeric", minute: "2-digit", hour12: true } as const
  return `${zoned(start, timezone, time)} – ${zoned(end, timezone, time)}`
}

function DateTile({ iso, timezone }: { iso: string; timezone: string }) {
  return (
    <div
      aria-hidden="true"
      className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-blue-soft text-blue-soft-foreground"
    >
      <span className="text-[11px] font-bold tracking-[.08em] uppercase">
        {zoned(iso, timezone, { month: "short" })}
      </span>
      <span className="font-heading text-2xl leading-none font-bold tabular-nums">
        {zoned(iso, timezone, { day: "numeric" })}
      </span>
    </div>
  )
}

function ReservationCard({
  reservation,
}: {
  reservation: PlayerReservationSummary
}) {
  const { venue, items, status } = reservation
  const first = items[0]
  const badge = STATUS[status]
  const needsPayment = status === "AWAITING_PAYMENT"
  const href = `/bookings/confirmed?ref=${encodeURIComponent(reservation.reference)}`

  return (
    <li>
      <article className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 md:p-5">
        <div className="flex items-start gap-4">
          {first ? <DateTile iso={first.start} timezone={venue.timezone} /> : null}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2 className="font-heading text-lg leading-tight font-bold md:text-xl">
                <Link
                  className="rounded-sm outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                  href={`/venues/${venue.slug}`}
                >
                  {venue.name}
                </Link>
              </h2>
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold",
                  badge.className
                )}
              >
                {badge.label}
              </span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Ref{" "}
              <span className="font-mono text-foreground">{reservation.reference}</span>
            </p>
            {needsPayment && reservation.holdExpiresAt ? (
              <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <ClockIcon
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
                Held until{" "}
                {formatHoldUntil(reservation.holdExpiresAt, venue.timezone)}
              </p>
            ) : null}
          </div>
          <span className="shrink-0 text-right text-lg font-bold tabular-nums">
            {formatPrice(reservation.total)}
          </span>
        </div>

        <ul className="divide-y divide-border rounded-2xl bg-muted/60">
          {items.map((item) => (
            <li
              className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              key={item.bookingId}
            >
              <span className="font-semibold">{item.courtName}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {zoned(item.start, venue.timezone, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
                {" · "}
                {timeRange(item.start, item.end, venue.timezone)}
              </span>
            </li>
          ))}
          {reservation.equipment.map((line) => (
            <li
              className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              key={line.equipmentId}
            >
              <span className="font-semibold break-words">{line.name}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                Equipment · {line.quantity} × {formatPrice(line.unitPrice)}
              </span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-muted-foreground">
            Times shown in {venue.timezone}
          </span>
          <Button
            asChild
            className="min-h-11 rounded-full px-5"
            variant={needsPayment ? "default" : "outline"}
          >
            <Link href={href}>
              {needsPayment ? "Pay now" : "View booking"}{" "}
              <ArrowUpRightIcon aria-hidden="true" className="size-4" data-icon="inline-end" />
            </Link>
          </Button>
        </div>
      </article>
    </li>
  )
}

function LoadingList() {
  return (
    <div aria-label="Loading your bookings" className="space-y-4" role="status">
      <span className="sr-only">Loading your bookings…</span>
      {[0, 1, 2].map((row) => (
        <div
          className="space-y-4 rounded-3xl border border-border bg-card p-5"
          key={row}
        >
          <div className="flex gap-4">
            <Skeleton className="size-16 rounded-2xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-6 w-48 max-w-full" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
          <Skeleton className="h-14 w-full rounded-2xl" />
        </div>
      ))}
    </div>
  )
}

function MyBookingsPage() {
  const query = useMyReservations()
  const reservations = selectMyBookings(query.data?.reservations ?? [])
  const count = reservations.length

  return (
    <div className="site-theme flex min-h-svh flex-col bg-background font-sans text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1072px] flex-1 px-4 py-10 md:py-14">
        <header className="mb-8 flex flex-col gap-2">
          <h1 className="font-heading text-[clamp(32px,4.5vw,48px)] leading-[1.08] font-bold tracking-[-0.03em] text-balance">
            My bookings
          </h1>
          <p className="max-w-[52ch] text-[17px] text-muted-foreground">
            {query.isSuccess && count > 0
              ? `${count} active ${count === 1 ? "booking" : "bookings"}, soonest first.`
              : "Reservations waiting for payment, under review, or coming up."}
          </p>
        </header>

        {query.isPending ? (
          <LoadingList />
        ) : query.isError ? (
          <section
            className="flex flex-col items-start gap-4 rounded-3xl border border-border bg-card p-6"
            role="alert"
          >
            <p className="font-semibold">
              {getApiErrorMessage(query.error, "We couldn’t load your bookings.")}
            </p>
            <Button
              className="min-h-11 rounded-full px-5"
              onClick={() => void query.refetch()}
              variant="outline"
            >
              Try again
            </Button>
          </section>
        ) : count === 0 ? (
          <section className="flex flex-col items-start gap-4 rounded-3xl border border-dashed border-border bg-card p-8 md:p-12">
            <h2 className="font-heading text-2xl font-bold tracking-[-0.02em]">
              No current bookings
            </h2>
            <p className="max-w-[48ch] text-muted-foreground">
              When you reserve a court, it shows up here with its status, so you
              can come back to pay or check on it.
            </p>
            <Button asChild className="min-h-11 rounded-full px-5">
              <Link href="/venues">
                Find a court <ArrowUpRightIcon aria-hidden="true" className="size-4" data-icon="inline-end" />
              </Link>
            </Button>
          </section>
        ) : (
          <ul className="flex flex-col gap-4">
            {reservations.map((reservation) => (
              <ReservationCard key={reservation.reference} reservation={reservation} />
            ))}
          </ul>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

export { MyBookingsPage }
