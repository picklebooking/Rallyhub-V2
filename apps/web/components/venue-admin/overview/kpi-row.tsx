import {
  CalendarIcon,
  LayoutGridIcon,
  TrendingUpIcon,
  TriangleAlertIcon,
} from "lucide-react"
import type { VenueDashboardResponse } from "@workspace/shared"

import { Sparkline } from "@/components/venue-admin/overview/sparkline"
import { ProgressBar, StatCard, StatGrid } from "@/components/venue-admin/ui"
import { formatPrice } from "@/lib/booking/money"
import { actionSummary } from "@/lib/venue-admin/overview-attention"
import { deltaView } from "@/lib/venue-admin/overview-view"

const hours = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1)

/** Four day-at-a-glance tiles from the dashboard response. */
function KpiRow({
  data,
  unpaidBookings,
  closures,
}: {
  data: VenueDashboardResponse
  unpaidBookings: number
  closures: number
}): React.JSX.Element {
  const { kpis } = data
  const delta = deltaView(kpis.revenueDeltaPercent)
  const payments = kpis.paymentsToVerify.count
  const utilization = kpis.utilization

  return (
    <StatGrid label="Today at a glance">
      <StatCard
        footnote={
          <span>
            {kpis.bookings.confirmed} confirmed, {kpis.bookings.notYetPaid} not
            yet paid
          </span>
        }
        icon={<CalendarIcon />}
        label="Today's bookings"
        value={kpis.bookings.total}
      />
      <StatCard
        footnote={
          delta.kind === "none" ? (
            <span>No comparison yet</span>
          ) : (
            <span>
              <span
                className={
                  delta.kind === "up"
                    ? "font-semibold text-ok"
                    : delta.kind === "down"
                      ? "font-semibold text-bad"
                      : "font-semibold"
                }
              >
                {delta.text}
              </span>{" "}
              vs same weekday last week
            </span>
          )
        }
        icon={<TrendingUpIcon />}
        label="Revenue today"
        tone="ok"
        trailing={
          <Sparkline
            className="text-ok"
            values={data.revenueByDay.map((day) => Number(day.revenue))}
          />
        }
        value={formatPrice(kpis.revenue)}
      />
      <StatCard
        icon={<LayoutGridIcon />}
        label="Court utilization"
        tone="info"
        value={utilization === null ? "—" : `${Math.round(utilization)}%`}
      >
        <div className="flex flex-col gap-1.5">
          <ProgressBar
            label="Court hours booked today"
            value={utilization ?? 0}
          />
          <p className="text-[12.5px] text-muted-foreground">
            {utilization === null
              ? "No opening hours today"
              : `${hours(kpis.courtHoursBooked)} of ${hours(kpis.courtHoursOpen)} bookable hours today`}
          </p>
        </div>
      </StatCard>
      <StatCard
        footnote={
          <span>
            {actionSummary({
              payments,
              bookings: unpaidBookings,
              closures,
            })}
          </span>
        }
        icon={<TriangleAlertIcon />}
        label="Needs your action"
        tone="warn"
        value={payments + unpaidBookings + closures}
      />
    </StatGrid>
  )
}

export { KpiRow }
