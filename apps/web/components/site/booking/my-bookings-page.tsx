"use client"

import { useState } from "react"
import Link from "next/link"
import { motion, useReducedMotion } from "framer-motion"
import { ArrowUpRightIcon, ClockIcon, PackageIcon } from "lucide-react"
import type { PlayerReservationSummary } from "@workspace/shared"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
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
import { ReviewPrompts } from "./review-prompts"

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

/** Live "mm:ss left" under an unpaid booking's status, red in the last two minutes. */
function HoldTimer({ holdExpiresAt }: { holdExpiresAt: string | null }) {
  const clock = useHoldClock(holdExpiresAt)
  if (!holdExpiresAt) return null
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium tabular-nums",
        clock.ended
          ? "text-muted-foreground"
          : clock.warning
            ? "text-destructive"
            : "text-blue-soft-foreground"
      )}
    >
      <ClockIcon aria-hidden="true" className="size-3.5" />
      {clock.ended ? (
        "Hold ended"
      ) : (
        <span role="timer">{clock.clock} left</span>
      )}
    </span>
  )
}

function StatusBadge({ status }: { status: Status }) {
  const badge = STATUS[status]
  return (
    <span
      className={cn(
        "inline-flex min-h-7 items-center gap-2 rounded-full px-3 text-xs font-medium whitespace-nowrap",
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
  )
}

function ReservationRow({
  reservation,
  nowMs,
}: {
  reservation: PlayerReservationSummary
  nowMs: number
}) {
  const { venue, items, status } = reservation
  const first = items[0]
  const needsPayment = status === "AWAITING_PAYMENT"
  const ended = status === "CANCELLED" || status === "EXPIRED"
  const when = first ? relativeDayLabel(first.start, venue.timezone, nowMs) : ""
  const href = `/bookings/confirmed?ref=${encodeURIComponent(reservation.reference)}`

  return (
    <TableRow
      className={cn(
        // Phones: each row becomes a 2-column stack, no sideways scrolling.
        "max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-start max-md:gap-x-3 max-md:gap-y-3 max-md:p-4",
        ended && "opacity-70"
      )}
    >
      <TableCell className="align-top md:min-w-[132px] max-md:col-start-1 max-md:row-start-1 max-md:p-0">
        {first ? (
          <div className="grid gap-0.5">
            <span className="font-heading font-medium">
              {zoned(first.start, venue.timezone, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            {when && !ended ? (
              <span
                className={cn(
                  "text-xs font-medium",
                  when === "Today" || when === "Tomorrow"
                    ? "text-primary"
                    : "text-muted-foreground"
                )}
              >
                {when}
              </span>
            ) : null}
          </div>
        ) : null}
      </TableCell>
      <TableCell className="align-top md:min-w-[200px] max-md:col-start-1 max-md:row-start-2 max-md:p-0">
        <div className="grid gap-0.5">
          <Link
            className="w-fit rounded-sm font-semibold outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
            href={`/venues/${venue.slug}`}
          >
            {venue.name}
          </Link>
          <span className="font-mono text-xs text-muted-foreground">
            {reservation.reference}
          </span>
        </div>
      </TableCell>
      <TableCell className="align-top md:min-w-[220px] max-md:col-span-2 max-md:row-start-3 max-md:rounded-2xl max-md:bg-muted max-md:p-3">
        <ul className="grid gap-1.5">
          {items.map((item) => (
            <li className="grid gap-0.5" key={item.bookingId}>
              <span className="font-medium">{item.courtName}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {timeRange(item.start, item.end, venue.timezone)}
              </span>
            </li>
          ))}
          {reservation.equipment.map((line) => (
            <li
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
              key={line.equipmentId}
            >
              <PackageIcon aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="break-words">
                {line.quantity} × {line.name}
              </span>
            </li>
          ))}
        </ul>
      </TableCell>
      <TableCell className="align-top max-md:col-start-2 max-md:row-start-2 max-md:p-0">
        <div className="grid justify-items-start gap-1.5 max-md:justify-items-end">
          <StatusBadge status={status} />
          {needsPayment ? (
            <HoldTimer holdExpiresAt={reservation.holdExpiresAt} />
          ) : null}
        </div>
      </TableCell>
      <TableCell className="text-right align-top font-heading font-medium tabular-nums max-md:col-start-2 max-md:row-start-1 max-md:p-0 max-md:text-lg">
        {formatPrice(reservation.total)}
      </TableCell>
      <TableCell className="text-right align-top max-md:col-span-2 max-md:row-start-4 max-md:p-0">
        <Button
          asChild
          className="rounded-full max-md:min-h-11 max-md:w-full"
          size="sm"
          variant={needsPayment ? "default" : "outline"}
        >
          <Link href={href}>
            {needsPayment ? "Pay now" : "View"}{" "}
            <ArrowUpRightIcon
              aria-hidden="true"
              className="size-4"
              data-icon="inline-end"
            />
          </Link>
        </Button>
      </TableCell>
    </TableRow>
  )
}

function GroupSection({
  group,
  index,
  nowMs,
}: {
  group: MyBookingsGroup
  index: number
  nowMs: number
}) {
  const reduce = useReducedMotion()
  const count = group.reservations.length
  const timezones = new Set(group.reservations.map((r) => r.venue.timezone))
  return (
    <motion.section
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby={`group-${group.id}`}
      className="scroll-mt-24"
      id={group.id}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      transition={{ duration: 0.5, ease: EASE, delay: Math.min(index, 4) * 0.08 }}
    >
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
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
      <div
        className={cn(
          "overflow-hidden rounded-3xl border bg-card",
          group.id === "payment" ? "border-primary" : "border-border"
        )}
      >
        <Table>
          <TableHeader className="max-md:hidden">
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-11 px-4">Date</TableHead>
              <TableHead className="h-11 px-4">Venue</TableHead>
              <TableHead className="h-11 px-4">Courts</TableHead>
              <TableHead className="h-11 px-4">Status</TableHead>
              <TableHead className="h-11 px-4 text-right">Total</TableHead>
              <TableHead className="h-11 px-4">
                <span className="sr-only">Action</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {group.reservations.map((reservation) => (
              <ReservationRow
                key={reservation.reference}
                nowMs={nowMs}
                reservation={reservation}
              />
            ))}
          </TableBody>
        </Table>
      </div>
      {timezones.size === 1 ? (
        <p className="mt-2 px-2 text-xs text-muted-foreground">
          Times shown in {[...timezones][0]}
        </p>
      ) : (
        <p className="mt-2 px-2 text-xs text-muted-foreground">
          Times are shown in each venue&apos;s own time zone.
        </p>
      )}
    </motion.section>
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
    <div aria-label="Loading your bookings" role="status">
      <span className="sr-only">Loading your bookings…</span>
      <Skeleton className="mb-3 h-7 w-56" />
      <div className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card">
        {[0, 1, 2, 3].map((row) => (
          <div className="flex items-center gap-4 px-4 py-5" key={row}>
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-5 w-40 max-w-full flex-1" />
            <Skeleton className="hidden h-5 w-32 md:block" />
            <Skeleton className="h-7 w-28 rounded-full" />
            <Skeleton className="h-5 w-16" />
          </div>
        ))}
      </div>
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

        <ReviewPrompts />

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
                  index={i}
                  key={group.id}
                  nowMs={nowMs}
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
