"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  RiArrowRightLine,
  RiCheckLine,
  RiErrorWarningLine,
  RiTimeLine,
} from "@remixicon/react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"

import { AnimatedNumber } from "@/components/venue-admin/overview/animated-number"
import {
  ReservationReviewDialog,
  type AdminReservation,
} from "@/components/venue-admin/reservation-review-dialog"
import { useAnimatedList } from "@/hooks/venue-admin/use-animated-list"
import { useVenueReservations } from "@/hooks/venue-admin/use-venue-admin"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"
import { formatReservationTime } from "@/lib/booking/reservation-view"
import { formatWait } from "@/lib/venue-admin/dashboard-view"
import { waitSeverity, type Severity } from "@/lib/venue-admin/overview-view"

const SHOWN = 3
const NONE: AdminReservation[] = []
const wholeNumber = (n: number) => String(Math.round(n))

const CHIP: Record<Severity, string> = {
  normal: "bg-hero-foreground/15 text-hero-foreground",
  warn: "bg-ball text-ball-foreground",
  critical: "bg-background text-closed",
}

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

/** Oldest proof first; a missing timestamp sorts last. */
function oldestFirst(rows: readonly AdminReservation[]): AdminReservation[] {
  const time = (row: AdminReservation) =>
    row.submittedAt ? Date.parse(row.submittedAt) : Number.POSITIVE_INFINITY
  return [...rows].sort((a, b) => time(a) - time(b))
}

function WaitChip({ minutes }: { minutes: number | null }) {
  if (minutes === null) return null
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap tabular-nums transition-colors duration-300",
        CHIP[waitSeverity(minutes)]
      )}
    >
      <RiTimeLine aria-hidden="true" className="size-3.5" />
      {formatWait(minutes)}
    </span>
  )
}

function QueueRow({
  row,
  now,
  leaving,
  fresh,
  onReview,
}: {
  row: AdminReservation
  now: Date | null
  leaving: boolean
  fresh: boolean
  onReview: (row: AdminReservation) => void
}) {
  const first = row.items[0]
  const more = row.items.length - 1
  const name = row.player.name ?? row.player.email
  return (
    <li
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-[450ms] ease-out motion-reduce:transition-none",
        leaving ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
        fresh &&
          "animate-in duration-300 fade-in slide-in-from-top-2 motion-reduce:animate-none"
      )}
      inert={leaving}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-hero-foreground/20 py-3 first:border-t-0 sm:flex-nowrap">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-hero-foreground/30 bg-hero-foreground/10 text-sm font-semibold"
          >
            {initials(name)}
          </span>
          <span className="flex min-w-0 flex-[1_1_9rem] flex-col">
            <span className="truncate text-[15px] font-semibold">{name}</span>
            <span className="truncate text-sm text-hero-muted">
              {first
                ? `${first.courtName}${more > 0 ? ` +${more} more` : ""} · ${formatReservationTime(first.start, row.venue.timezone)}`
                : "Booking"}
            </span>
          </span>
          <span className="text-[15px] font-semibold tabular-nums sm:min-w-20 sm:text-right">
            {formatPrice(row.total)}
          </span>
          <WaitChip minutes={minutesSince(row.submittedAt, now)} />
          <Button
            className="min-h-11 rounded-full border-hero-foreground/40 bg-transparent px-5 text-hero-foreground hover:border-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground"
            onClick={() => onReview(row)}
            type="button"
            variant="outline"
          >
            Review
          </Button>
        </div>
      </div>
    </li>
  )
}

function NeedsAttention({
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
  const rows = useMemo(
    () => (query.data ? oldestFirst(query.data.reservations) : NONE),
    [query.data]
  )
  const shown = useMemo(() => rows.slice(0, SHOWN), [rows])
  const entries = useAnimatedList(shown, (row) => row.reference)

  if (query.isPending)
    return (
      <Skeleton
        aria-label="Loading payments to verify"
        className="h-40 w-full rounded-[24px]"
        role="status"
      />
    )

  if (query.isError)
    return (
      <section
        aria-labelledby="attention-heading"
        className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[24px] border border-closed-border bg-card p-5 md:p-6"
        role="alert"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-closed/10 text-closed">
          <RiErrorWarningLine aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-[1_1_16rem]">
          <h2 className="font-semibold" id="attention-heading">
            We couldn&apos;t load payments to verify
          </h2>
          <p className="text-sm text-muted-foreground">
            {getApiErrorMessage(
              query.error,
              "Your bookings are safe. Try again."
            )}
          </p>
        </div>
        <Button
          className="min-h-11 rounded-full px-5"
          onClick={() => void query.refetch()}
          type="button"
          variant="outline"
        >
          Try again
        </Button>
      </section>
    )

  const count = rows.length
  const oldest = minutesSince(rows[0]?.submittedAt ?? null, now)
  const waiting = entries.length > 0
  const extra = count - shown.length

  return (
    <section
      aria-labelledby="attention-heading"
      className={cn(
        "relative overflow-hidden rounded-[24px] border p-5 transition-colors duration-500 md:p-6",
        waiting
          ? "border-transparent bg-hero text-hero-foreground md:px-8 md:py-7"
          : "border-border bg-card text-card-foreground"
      )}
    >
      {waiting ? (
        <div className="animate-in duration-500 fade-in motion-reduce:animate-none">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span
                  aria-hidden="true"
                  className="font-heading text-[clamp(46px,6vw,64px)] leading-[0.95] font-extrabold tracking-[-0.03em] text-ball tabular-nums"
                >
                  <AnimatedNumber format={wholeNumber} value={count} />
                </span>
                <h2
                  className="font-heading text-[clamp(18px,2.2vw,24px)] font-bold tracking-[-0.02em]"
                  id="attention-heading"
                >
                  <span className="sr-only">{count} </span>
                  {count === 1
                    ? "payment proof to verify"
                    : "payment proofs to verify"}
                </h2>
              </div>
              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-hero-muted">
                {oldest !== null ? (
                  <>
                    <span className="text-hero-foreground">Oldest waiting</span>
                    <WaitChip minutes={oldest} />
                  </>
                ) : null}
                <span>Players are waiting for you to confirm.</span>
              </p>
            </div>
            <Button
              asChild
              className="min-h-11 rounded-full border-transparent bg-ball px-5 font-bold text-ball-foreground hover:bg-ball/90"
            >
              <Link href={paymentsHref}>
                Review all payments
                <RiArrowRightLine aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <ul className="mt-5">
            {entries.map((entry) => (
              <QueueRow
                fresh={entry.fresh}
                key={entry.key}
                leaving={entry.leaving}
                now={now}
                onReview={setSelected}
                row={entry.item}
              />
            ))}
          </ul>
          {extra > 0 ? (
            <p className="border-t border-hero-foreground/20 pt-3 text-sm text-hero-muted">
              {extra} more waiting.{" "}
              <Link
                className="rounded-sm font-semibold text-hero-foreground underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-hero-foreground/60"
                href={paymentsHref}
              >
                See all in Payments
              </Link>
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex animate-in flex-wrap items-center gap-x-4 gap-y-2 duration-500 fade-in motion-reduce:animate-none">
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-success-soft text-success-soft-foreground"
          >
            <RiCheckLine className="size-6" />
          </span>
          <div className="min-w-0">
            <h2
              className="font-heading text-lg font-bold tracking-[-0.015em]"
              id="attention-heading"
            >
              All caught up
            </h2>
            <p className="text-sm text-muted-foreground">
              No payment proofs are waiting. New ones appear here as players
              upload them.
            </p>
          </div>
        </div>
      )}

      <ReservationReviewDialog
        onClose={() => setSelected(null)}
        reservation={selected}
        venueId={venueId}
      />
    </section>
  )
}

export { NeedsAttention }
