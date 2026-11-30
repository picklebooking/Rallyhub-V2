"use client"

import type { UseQueryResult } from "@tanstack/react-query"
import type { VenueDashboardResponse } from "@workspace/shared"

import { AnimatedNumber } from "@/components/venue-admin/overview/animated-number"
import {
  SectionError,
  SectionHeading,
  SectionNote,
  SectionSkeleton,
} from "@/components/venue-admin/overview/section-state"
import { formatPrice } from "@/lib/booking/money"

const wholeNumber = (n: number) => String(Math.round(n))
const percent = (n: number) => `${Math.round(n)}%`
const pesos = (n: number) => formatPrice(n.toFixed(2))

const CELL = "flex min-w-0 flex-col gap-2.5 p-5 md:p-6"
const LABEL = "text-sm font-semibold"
const VALUE =
  "font-heading text-[clamp(32px,3.6vw,42px)] leading-none font-extrabold tracking-[-0.03em] tabular-nums"
const MEANING = "text-[13px] text-muted-foreground"

function hours(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

function Period() {
  return (
    <span className="rounded-full border border-line-soft bg-surface-soft px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
      Today
    </span>
  )
}

function Bar({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div
      aria-label={label}
      className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-line-soft"
      role="img"
    >
      {children}
    </div>
  )
}

function TodaysSnapshot({
  query,
  isSetup,
}: {
  query: UseQueryResult<VenueDashboardResponse>
  isSetup: boolean
}) {
  const heading = (
    <SectionHeading
      id="snapshot-heading"
      note="Counts reset at midnight, venue time."
      title="Today's snapshot"
    />
  )

  if (isSetup)
    return (
      <section aria-labelledby="snapshot-heading" className="space-y-3">
        {heading}
        <SectionNote title="Today's numbers appear once your venue is live">
          Bookings, court occupancy and confirmed value show up here after the
          first booking.
        </SectionNote>
      </section>
    )
  if (query.isPending)
    return (
      <section aria-labelledby="snapshot-heading" className="space-y-3">
        {heading}
        <SectionSkeleton className="h-40" label="Loading today's snapshot" />
      </section>
    )
  if (query.isError || !query.data)
    return (
      <section aria-labelledby="snapshot-heading" className="space-y-3">
        {heading}
        <SectionError
          error={query.error}
          onRetry={() => void query.refetch()}
          title="We couldn't load today's snapshot"
        />
      </section>
    )

  const { kpis } = query.data
  const total = kpis.bookings.total
  const utilization = kpis.utilization

  return (
    <section aria-labelledby="snapshot-heading" className="space-y-3">
      {heading}
      <div className="grid overflow-hidden rounded-[24px] border border-border bg-card sm:grid-cols-3 [&>*]:border-b [&>*]:border-line-soft sm:[&>*]:border-b-0 sm:[&>*+*]:border-l [&>*:last-child]:border-b-0">
        <div className={CELL}>
          <div className="flex items-center justify-between gap-2">
            <span className={LABEL}>Bookings today</span>
            <Period />
          </div>
          <span className={VALUE}>
            <AnimatedNumber format={wholeNumber} value={total} />
          </span>
          <p className="text-sm">
            <span className="font-semibold tabular-nums">
              {kpis.bookings.confirmed}
            </span>{" "}
            confirmed ·{" "}
            <span className="font-semibold tabular-nums">
              {kpis.bookings.notYetPaid}
            </span>{" "}
            waiting on payment
          </p>
          <Bar
            label={`${kpis.bookings.confirmed} confirmed and ${kpis.bookings.notYetPaid} waiting on payment`}
          >
            <i
              className="block h-full rounded-full bg-primary transition-[width] duration-700 ease-out motion-reduce:transition-none"
              style={{
                width: total
                  ? `${(kpis.bookings.confirmed / total) * 100}%`
                  : 0,
              }}
            />
            <i
              className="block h-full rounded-full border border-dashed border-primary bg-blue-soft transition-[width] duration-700 ease-out motion-reduce:transition-none"
              style={{
                width: total
                  ? `${(kpis.bookings.notYetPaid / total) * 100}%`
                  : 0,
              }}
            />
          </Bar>
          <p className={MEANING}>
            Reservations for today&apos;s slots, not counting cancelled ones.
          </p>
        </div>

        <div className={CELL}>
          <div className="flex items-center justify-between gap-2">
            <span className={LABEL}>Court occupancy</span>
            <Period />
          </div>
          {utilization === null ? (
            <>
              <span className={VALUE}>Closed</span>
              <p className="text-sm text-muted-foreground">
                No opening hours today
              </p>
            </>
          ) : (
            <>
              <span className={VALUE}>
                <AnimatedNumber format={percent} value={utilization} />
              </span>
              <p className="text-sm">
                <span className="font-semibold tabular-nums">
                  {hours(kpis.courtHoursBooked)}
                </span>{" "}
                of{" "}
                <span className="font-semibold tabular-nums">
                  {hours(kpis.courtHoursOpen)}
                </span>{" "}
                court-hours booked
              </p>
              <Bar
                label={`${Math.round(utilization)} percent of court hours booked`}
              >
                <i
                  className="block h-full rounded-full bg-primary transition-[width] duration-700 ease-out motion-reduce:transition-none"
                  style={{ width: `${Math.min(100, utilization)}%` }}
                />
              </Bar>
            </>
          )}
          <p className={MEANING}>
            Booked court-hours out of all open court-hours today.
            Waiting-on-payment bookings count as booked.
          </p>
        </div>

        <div className={CELL}>
          <div className="flex items-center justify-between gap-2">
            <span className={LABEL}>Confirmed booking value</span>
            <Period />
          </div>
          <span className={VALUE}>
            <AnimatedNumber format={pesos} value={Number(kpis.revenue)} />
          </span>
          <p className="text-sm">
            {kpis.bookings.confirmed > 0 ? (
              <>
                From{" "}
                <span className="font-semibold tabular-nums">
                  {kpis.bookings.confirmed}
                </span>{" "}
                confirmed{" "}
                {kpis.bookings.confirmed === 1 ? "booking" : "bookings"}
              </>
            ) : (
              <span className="text-muted-foreground">
                No confirmed bookings yet
              </span>
            )}
          </p>
          <p className={MEANING}>
            What today&apos;s paid and confirmed bookings are worth.
          </p>
        </div>
      </div>
      {total === 0 && utilization !== null ? (
        <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-3 text-sm text-muted-foreground">
          No bookings yet today. Open slots stay available for new reservations.
        </p>
      ) : null}
    </section>
  )
}

export { TodaysSnapshot }
