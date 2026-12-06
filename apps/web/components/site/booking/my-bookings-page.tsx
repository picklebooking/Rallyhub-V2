"use client"

import { useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowUpRightIcon, ClockIcon, PackageIcon } from "lucide-react"
import type { PlayerReservationSummary } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { cn } from "@workspace/ui/lib/utils"
import { SiteFooter } from "@/components/site/shell/site-footer"
import { SiteHeader } from "@/components/site/shell/site-header"
import { useMyReservations } from "@/hooks/reservations/use-my-reservations"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { formatPrice } from "@/lib/booking/money"
import {
  groupMyBookings,
  relativeDayLabel,
  type MyBookingsGroup,
} from "@/lib/bookings/my-bookings-view"
import { useHoldClock } from "./hold-countdown"

type Status = PlayerReservationSummary["status"]

const STATUS: Record<
  Status,
  { label: string; className: string; dot: string; pulse?: boolean }
> = {
  AWAITING_PAYMENT: {
    label: "Awaiting payment",
    className: "bg-ball text-ball-foreground",
    dot: "bg-ball-foreground",
    pulse: true,
  },
  PAYMENT_SUBMITTED: {
    label: "Payment submitted",
    className: "bg-blue-soft text-blue-soft-foreground",
    dot: "bg-primary",
    pulse: true,
  },
  CONFIRMED: {
    label: "Confirmed",
    className: "bg-success-soft text-success-soft-foreground",
    dot: "bg-success",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
  EXPIRED: {
    label: "Expired",
    className: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
}

const EASE = [0.22, 1, 0.36, 1] as const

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

function DateTile({
  iso,
  timezone,
  muted,
}: {
  iso: string
  timezone: string
  muted: boolean
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex size-[72px] shrink-0 flex-col items-center justify-center rounded-2xl",
        muted
          ? "bg-muted text-muted-foreground"
          : "bg-blue-soft text-blue-soft-foreground"
      )}
    >
      <span className="text-[11px] font-semibold tracking-[.08em] uppercase">
        {zoned(iso, timezone, { weekday: "short" })}
      </span>
      <span className="font-heading text-[28px] leading-none font-semibold tabular-nums">
        {zoned(iso, timezone, { day: "numeric" })}
      </span>
      <span className="text-[11px] font-semibold tracking-[.08em] uppercase">
        {zoned(iso, timezone, { month: "short" })}
      </span>
    </div>
  )
}

/** Live countdown strip on bookings that are still waiting for payment. */
function HoldStrip({
  holdExpiresAt,
  timezone,
}: {
  holdExpiresAt: string | null
  timezone: string
}) {
  const clock = useHoldClock(holdExpiresAt)
  if (!holdExpiresAt) return null
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm font-semibold md:px-6",
        clock.ended
          ? "bg-muted text-muted-foreground"
          : clock.warning
            ? "bg-destructive/10 text-destructive"
            : "bg-blue-soft text-blue-soft-foreground"
      )}
    >
      <ClockIcon aria-hidden="true" className="size-4" />
      {clock.ended ? (
        <span>Hold ended. Open the booking to see if you can still pay.</span>
      ) : (
        <>
          <span className="tabular-nums" role="timer">
            {clock.clock} left
          </span>
          <span className="font-normal opacity-80">
            to pay · held until{" "}
            {zoned(holdExpiresAt, timezone, {
              hour: "numeric",
              minute: "2-digit",
              hour12: true,
            })}
          </span>
        </>
      )}
    </div>
  )
}

function ReservationCard({
  reservation,
  index,
  nowMs,
}: {
  reservation: PlayerReservationSummary
  index: number
  nowMs: number
}) {
  const reduce = useReducedMotion()
  const { venue, items, status } = reservation
  const first = items[0]
  const badge = STATUS[status]
  const needsPayment = status === "AWAITING_PAYMENT"
  const ended = status === "CANCELLED" || status === "EXPIRED"
  const when = first ? relativeDayLabel(first.start, venue.timezone, nowMs) : ""
  const isPast = when === "Past"
  const href = `/bookings/confirmed?ref=${encodeURIComponent(reservation.reference)}`

  return (
    <motion.li
      animate={{ opacity: 1, y: 0 }}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      transition={{ duration: 0.5, ease: EASE, delay: Math.min(index, 6) * 0.06 }}
    >
      <article
        className={cn(
          "overflow-hidden rounded-[28px] border bg-card transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:transform-none",
          needsPayment ? "border-primary" : "border-border",
          ended && "opacity-80"
        )}
      >
        {needsPayment ? (
          <HoldStrip
            holdExpiresAt={reservation.holdExpiresAt}
            timezone={venue.timezone}
          />
        ) : null}
        <div className="flex flex-col gap-5 p-5 md:p-6">
          <div className="flex items-start gap-4">
            {first ? (
              <DateTile
                iso={first.start}
                muted={ended || isPast}
                timezone={venue.timezone}
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <h3 className="font-heading text-lg leading-tight font-semibold md:text-xl">
                  <Link
                    className="rounded-sm outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                    href={`/venues/${venue.slug}`}
                  >
                    {venue.name}
                  </Link>
                </h3>
                <span
                  className={cn(
                    "inline-flex min-h-7 items-center gap-2 rounded-full px-3 text-xs font-semibold",
                    badge.className
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full",
                      badge.dot,
                      badge.pulse && "motion-safe:animate-pulse"
                    )}
                  />
                  {badge.label}
                </span>
              </div>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
                <span>
                  Ref{" "}
                  <span className="font-mono text-foreground">
                    {reservation.reference}
                  </span>
                </span>
                {when && !ended ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      className={cn(
                        "font-semibold",
                        when === "Today" || when === "Tomorrow"
                          ? "text-foreground"
                          : undefined
                      )}
                    >
                      {when}
                    </span>
                  </>
                ) : null}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-xs text-muted-foreground">Total</div>
              <div className="font-heading text-xl font-semibold tabular-nums md:text-2xl">
                {formatPrice(reservation.total)}
              </div>
            </div>
          </div>

          <ul className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border">
            {items.map((item) => (
              <li
                className="flex flex-col gap-0.5 bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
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
                className="flex items-center justify-between gap-3 bg-card px-4 py-3"
                key={line.equipmentId}
              >
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                  <PackageIcon
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground"
                  />
                  <span className="break-words">{line.name}</span>
                </span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {line.quantity} × {formatPrice(line.unitPrice)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                <ArrowUpRightIcon
                  aria-hidden="true"
                  className="size-4"
                  data-icon="inline-end"
                />
              </Link>
            </Button>
          </div>
        </div>
      </article>
    </motion.li>
  )
}

function GroupSection({
  group,
  offset,
  nowMs,
}: {
  group: MyBookingsGroup
  offset: number
  nowMs: number
}) {
  const count = group.reservations.length
  return (
    <section
      aria-labelledby={`group-${group.id}`}
      className="scroll-mt-24"
      id={group.id}
    >
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2
          className="font-heading text-xl font-semibold md:text-2xl"
          id={`group-${group.id}`}
        >
          {group.title}
        </h2>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground tabular-nums">
          {count}
        </span>
        <p className="w-full text-sm text-muted-foreground sm:w-auto">
          {group.description}
        </p>
      </div>
      <ul className="flex flex-col gap-4">
        {group.reservations.map((reservation, i) => (
          <ReservationCard
            index={offset + i}
            key={reservation.reference}
            nowMs={nowMs}
            reservation={reservation}
          />
        ))}
      </ul>
    </section>
  )
}

/** At-a-glance counts that jump to each section. */
function Overview({ groups }: { groups: MyBookingsGroup[] }) {
  if (groups.length < 2) return null
  return (
    <nav aria-label="Jump to a section" className="mb-8 flex flex-wrap gap-2">
      {groups.map((group) => (
        <a
          className={cn(
            "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
            group.id === "payment"
              ? "border-ball bg-ball text-ball-foreground hover:bg-ball/90"
              : "border-border bg-card hover:bg-muted"
          )}
          href={`#${group.id}`}
          key={group.id}
        >
          <span className="font-heading text-base tabular-nums">
            {group.reservations.length}
          </span>
          {group.title}
        </a>
      ))}
    </nav>
  )
}

function LoadingList() {
  return (
    <div aria-label="Loading your bookings" className="space-y-4" role="status">
      <span className="sr-only">Loading your bookings…</span>
      {[0, 1, 2].map((row) => (
        <div
          className="space-y-5 rounded-[28px] border border-border bg-card p-6"
          key={row}
        >
          <div className="flex gap-4">
            <Skeleton className="size-[72px] rounded-2xl" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-6 w-56 max-w-full" />
              <Skeleton className="h-4 w-40" />
            </div>
            <Skeleton className="h-10 w-20" />
          </div>
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ))}
    </div>
  )
}

function EmptyState() {
  return (
    <section className="flex flex-col items-center gap-5 rounded-[28px] border border-dashed border-border bg-card px-6 py-14 text-center md:py-20">
      <svg
        aria-hidden="true"
        className="h-16 w-24 fill-none stroke-muted-foreground"
        strokeWidth="1.4"
        viewBox="0 0 44 28"
      >
        <rect height="26" rx="2" width="42" x="1" y="1" />
        <path d="M22 1v26M14 1v26M30 1v26M1 14h13M30 14h13" />
      </svg>
      <div className="grid gap-2">
        <h2 className="font-heading text-2xl font-semibold">
          No bookings yet
        </h2>
        <p className="mx-auto max-w-[44ch] text-muted-foreground">
          When you reserve a court it shows up here with its status, so you can
          come back to pay or check on it.
        </p>
      </div>
      <Button asChild className="min-h-12 rounded-full px-6">
        <Link href="/venues">
          Find a court{" "}
          <ArrowUpRightIcon
            aria-hidden="true"
            className="size-4"
            data-icon="inline-end"
          />
        </Link>
      </Button>
    </section>
  )
}

function MyBookingsPage() {
  const query = useMyReservations()
  const [nowMs] = useState(() => Date.now())
  const groups = groupMyBookings(query.data?.reservations ?? [])
  const count = groups.reduce((sum, group) => sum + group.reservations.length, 0)
  const waiting = groups.find((g) => g.id === "payment")?.reservations.length ?? 0

  // Starting index of each group keeps the entrance stagger continuous across sections.
  const offsets = groups.map((_, i) =>
    groups.slice(0, i).reduce((sum, g) => sum + g.reservations.length, 0)
  )

  return (
    <div className="site-theme font-workspace flex min-h-svh flex-col bg-background font-sans text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1072px] flex-1 px-4 py-10 md:py-14">
        <header className="mb-8 flex flex-col gap-2">
          <p className="text-[13px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
            Your courts
          </p>
          <h1 className="font-heading text-3xl font-semibold tracking-normal md:text-4xl">
            My bookings
          </h1>
          <p className="max-w-[52ch] text-[17px] text-muted-foreground">
            {query.isSuccess && count > 0
              ? waiting > 0
                ? `${count} ${count === 1 ? "booking" : "bookings"}, ${waiting} waiting for your payment.`
                : `${count} ${count === 1 ? "booking" : "bookings"}, soonest first.`
              : "Reservations waiting for payment, under review, or coming up."}
          </p>
        </header>

        {query.isPending ? (
          <LoadingList />
        ) : query.isError ? (
          <section
            className="flex flex-col items-start gap-4 rounded-[28px] border border-border bg-card p-6"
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
          <EmptyState />
        ) : (
          <>
            <Overview groups={groups} />
            <div className="flex flex-col gap-12">
              {groups.map((group, i) => (
                <GroupSection
                  group={group}
                  key={group.id}
                  nowMs={nowMs}
                  offset={offsets[i] ?? 0}
                />
              ))}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

export { MyBookingsPage }
