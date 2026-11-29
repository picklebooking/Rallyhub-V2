import type { VenueDashboardKpis } from "@workspace/shared"

import { cn } from "@workspace/ui/lib/utils"

import { formatPrice } from "@/lib/booking/money"
import { formatWait, weekdayName } from "@/lib/venue-admin/dashboard-view"

const CELL = "flex flex-col gap-1.5 px-5 py-5 md:px-6"
const LABEL = "text-sm font-medium text-muted-foreground"
const VALUE =
  "font-heading text-[clamp(26px,2.6vw,32px)] leading-none font-semibold tracking-[-0.02em] tabular-nums"

function hours(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

function KpiStrip({ date, kpis }: { date: string; kpis: VenueDashboardKpis }) {
  const delta = kpis.revenueDeltaPercent
  const verify = kpis.paymentsToVerify
  return (
    <section
      aria-label="At a glance"
      className="grid overflow-hidden rounded-[24px] border border-border bg-card sm:grid-cols-2 xl:grid-cols-4 [&>*]:border-b [&>*]:border-line-soft xl:[&>*]:border-b-0 xl:[&>*+*]:border-l"
    >
      <div className={CELL}>
        <span className={LABEL}>Revenue</span>
        <span className={VALUE}>{formatPrice(kpis.revenue)}</span>
        <span
          className={cn(
            "text-sm",
            delta === null
              ? "text-muted-foreground"
              : delta >= 0
                ? "font-medium text-success-soft-foreground"
                : "font-medium text-closed"
          )}
        >
          {delta === null
            ? "Confirmed bookings for this day"
            : `${delta >= 0 ? "+" : "−"}${Math.round(Math.abs(delta))}% vs last ${weekdayName(date)}`}
        </span>
      </div>

      <div className={CELL}>
        <span className={LABEL}>Bookings</span>
        <span className={VALUE}>{kpis.bookings.total}</span>
        <span className="text-sm text-muted-foreground">
          {kpis.bookings.confirmed} confirmed · {kpis.bookings.notYetPaid} not
          yet paid
        </span>
      </div>

      <div className={CELL}>
        <span className={LABEL}>Court hours booked</span>
        {kpis.utilization === null ? (
          <>
            <span className={VALUE}>Closed</span>
            <span className="text-sm text-muted-foreground">
              No opening hours this day
            </span>
          </>
        ) : (
          <>
            <span className={VALUE}>
              {hours(kpis.courtHoursBooked)}{" "}
              <span className="font-sans text-base font-medium tracking-normal text-muted-foreground">
                of {hours(kpis.courtHoursOpen)}
              </span>
            </span>
            <div
              aria-label={`${Math.round(kpis.utilization)} percent of court hours booked`}
              className="mt-1 h-2 overflow-hidden rounded-full bg-blue-soft"
              role="img"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(100, kpis.utilization)}%` }}
              />
            </div>
          </>
        )}
      </div>

      <div className={cn(CELL, verify.count > 0 && "bg-ball/20")}>
        <span className={LABEL}>Payments to verify</span>
        <span className={VALUE}>{verify.count}</span>
        <span className="text-sm text-muted-foreground">
          {verify.count === 0
            ? "Nothing waiting"
            : verify.oldestWaitingMinutes === null
              ? "Waiting for review"
              : `Oldest waiting ${formatWait(verify.oldestWaitingMinutes)}`}
        </span>
      </div>
    </section>
  )
}

export { KpiStrip }
