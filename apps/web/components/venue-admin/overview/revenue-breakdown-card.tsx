import { ClockIcon } from "lucide-react"
import type { VenuePulseResponse } from "@workspace/shared"

import {
  ComingSoon,
  ListRow,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import { RevenueMetricsGrid } from "@/components/venue-admin/overview/revenue-metrics-grid"
import { formatPrice } from "@/lib/booking/money"
import { plural } from "@/lib/venue-admin/overview-attention"
import { deltaView, pulsePeriods } from "@/lib/venue-admin/overview-view"

function Amount({
  children,
}: {
  children: React.ReactNode
}): React.JSX.Element {
  return <span className="tabular-nums">{children}</span>
}

function Unavailable(): React.JSX.Element {
  return (
    <ComingSoon>
      <span className="text-muted-foreground tabular-nums">—</span>
    </ComingSoon>
  )
}

/**
 * Month-to-date totals. Platform fees, net revenue and remittance have no
 * backend yet, so those rows keep their place with a dash marked coming soon.
 */
function RevenueBreakdownCard({
  pulse,
}: {
  pulse: VenuePulseResponse
}): React.JSX.Element {
  const periods = pulsePeriods(pulse)
  const delta = deltaView(pulse.deltaPercent)
  const awaiting = pulse.awaiting.count
  return (
    <SectionCard aria-labelledby="bd-h">
      <SectionHeader
        description={`${periods.thisMonth} so far`}
        id="bd-h"
        title="Revenue breakdown"
      />
      <ListRow
        subtitle={`${periods.thisRange}, paid and confirmed`}
        title="Confirmed revenue"
        trailing={<Amount>{formatPrice(pulse.revenue)}</Amount>}
      />
      <ListRow
        subtitle={
          delta.kind === "none"
            ? periods.lastRange
            : `${periods.lastRange}, ${delta.text}`
        }
        title={`${periods.lastMonth}, same days`}
        trailing={
          <span className="text-muted-foreground tabular-nums">
            {formatPrice(pulse.previousRevenue)}
          </span>
        }
      />
      <ListRow
        subtitle={
          awaiting === 0
            ? "Nothing waiting on payment"
            : `${plural(awaiting, "booking", "bookings")}, not revenue yet`
        }
        title="Awaiting confirmation"
        trailing={<Amount>{formatPrice(pulse.awaiting.value)}</Amount>}
      />
      <ListRow
        subtitle="System usage fee"
        title="Platform fees"
        trailing={<Unavailable />}
      />
      <ListRow
        className="bg-surface-2"
        subtitle="Paid out via remittance"
        title="Net revenue"
        trailing={<Unavailable />}
      />
      <SectionBody className="px-5 py-3.5">
        <div className="flex items-center gap-2 text-[12.5px]">
          <ClockIcon
            aria-hidden="true"
            className="size-[15px] text-muted-foreground"
          />
          <span className="text-muted-foreground">Next remittance</span>
          <span className="ml-auto font-semibold text-muted-foreground">
            <Unavailable />
          </span>
        </div>
        <RevenueMetricsGrid />
      </SectionBody>
    </SectionCard>
  )
}

export { RevenueBreakdownCard }
