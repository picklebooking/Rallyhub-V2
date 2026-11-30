"use client"

import {
  RiArrowDownLine,
  RiArrowUpLine,
  RiSubtractLine,
} from "@remixicon/react"

import { cn } from "@workspace/ui/lib/utils"

import { AnimatedNumber } from "@/components/venue-admin/overview/animated-number"
import { PulseChart } from "@/components/venue-admin/overview/pulse-chart"
import {
  SectionError,
  SectionHeading,
  SectionNote,
  SectionSkeleton,
} from "@/components/venue-admin/overview/section-state"
import { useVenuePulse } from "@/hooks/venue-admin/use-venue-pulse"
import { formatPrice } from "@/lib/booking/money"
import {
  deltaView,
  pulsePeriods,
  type DeltaKind,
} from "@/lib/venue-admin/overview-view"

const pesos = (n: number) => formatPrice(n.toFixed(2))

const DELTA_STYLE: Record<DeltaKind, string> = {
  up: "bg-success-soft text-success-soft-foreground",
  down: "bg-closed/10 text-closed",
  flat: "bg-surface-soft text-muted-foreground",
  none: "bg-surface-soft text-muted-foreground",
}
const DELTA_ICON = {
  up: RiArrowUpLine,
  down: RiArrowDownLine,
  flat: RiSubtractLine,
  none: RiSubtractLine,
}

function BusinessPulse({
  venueId,
  isSetup,
}: {
  venueId: string
  isSetup: boolean
}) {
  const query = useVenuePulse(isSetup ? undefined : venueId)
  const data = query.data
  const periods = data ? pulsePeriods(data) : null
  const heading = (
    <SectionHeading
      id="pulse-heading"
      note={
        periods
          ? `${periods.thisMonth} so far, against the same days of ${periods.lastMonth}`
          : undefined
      }
      title="Business pulse"
    />
  )

  if (isSetup)
    return (
      <section aria-labelledby="pulse-heading" className="space-y-3">
        {heading}
        <SectionNote title="Revenue appears after your first confirmed booking">
          This month is compared with last month here once bookings start coming
          in.
        </SectionNote>
      </section>
    )
  if (query.isPending)
    return (
      <section aria-labelledby="pulse-heading" className="space-y-3">
        {heading}
        <SectionSkeleton className="h-72" label="Loading business pulse" />
      </section>
    )
  if (query.isError || !data || !periods)
    return (
      <section aria-labelledby="pulse-heading" className="space-y-3">
        {heading}
        <SectionError
          error={query.error}
          onRetry={() => void query.refetch()}
          title="We couldn't load the business pulse"
        />
      </section>
    )

  const delta = deltaView(data.deltaPercent)
  const Icon = DELTA_ICON[delta.kind]
  const awaitingCount = data.awaiting.count

  return (
    <section aria-labelledby="pulse-heading" className="space-y-3">
      {heading}
      <div className="grid gap-x-10 gap-y-6 rounded-[24px] border border-border bg-card p-5 md:p-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <p className="text-sm font-semibold">Revenue, month to date</p>
            <p className="text-[13px] text-muted-foreground">
              Paid and confirmed bookings, {periods.thisRange}
            </p>
          </div>
          <p className="font-heading text-[clamp(32px,3.8vw,44px)] leading-none font-extrabold tracking-[-0.03em] tabular-nums">
            <AnimatedNumber format={pesos} value={Number(data.revenue)} />
          </p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-bold tabular-nums",
                DELTA_STYLE[delta.kind]
              )}
            >
              {delta.kind === "none" ? null : (
                <Icon aria-hidden="true" className="size-3.5" />
              )}
              {delta.text}
            </span>
            {data.deltaPercent === null ? (
              <span>
                Last month had no confirmed revenue for {periods.lastRange}.
              </span>
            ) : (
              <span>
                vs. {periods.lastRange}:{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {formatPrice(data.previousRevenue)}
                </span>
              </span>
            )}
          </p>
          <div className="border-t border-line-soft pt-4">
            <p className="text-sm font-semibold">Not revenue yet</p>
            {awaitingCount > 0 ? (
              <p className="text-[13px] text-muted-foreground">
                <span className="font-semibold text-foreground tabular-nums">
                  {formatPrice(data.awaiting.value)}
                </span>{" "}
                across {awaitingCount}{" "}
                {awaitingCount === 1 ? "booking" : "bookings"} that{" "}
                {awaitingCount === 1 ? "is" : "are"} reserved or waiting for you
                to verify payment. It joins revenue once confirmed.
              </p>
            ) : (
              <p className="text-[13px] text-muted-foreground">
                Nothing is waiting on payment this month.
              </p>
            )}
          </div>
        </div>
        <div className="min-w-0">
          <PulseChart pulse={data} />
        </div>
      </div>
    </section>
  )
}

export { BusinessPulse }
