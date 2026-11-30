import type { VenuePulseResponse } from "@workspace/shared"

import { PulseChart } from "@/components/venue-admin/overview/pulse-chart"
import {
  ComingSoonBadge,
  SectionBody,
  SectionCard,
  SectionHeader,
  SegmentedControl,
} from "@/components/venue-admin/ui"
import { formatPrice } from "@/lib/booking/money"
import { pulsePeriods } from "@/lib/venue-admin/overview-view"

const RANGES = [
  { value: "7d", label: "7D" },
  { value: "28d", label: "28D" },
  { value: "90d", label: "90D" },
] as const

function LegendItem({
  swatch,
  children,
}: {
  swatch: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <span className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
      <span aria-hidden="true" className={`size-2.5 rounded-[3px] ${swatch}`} />
      {children}
    </span>
  )
}

/** Cumulative month-to-date revenue against last month. The range switch has no backend yet. */
function RevenueChartCard({
  pulse,
}: {
  pulse: VenuePulseResponse
}): React.JSX.Element {
  const periods = pulsePeriods(pulse)
  return (
    <SectionCard aria-labelledby="rev-h">
      <SectionHeader
        actions={
          <div className="flex items-center gap-2">
            <ComingSoonBadge />
            <SegmentedControl
              disabled
              label="Range"
              onChange={() => undefined}
              options={RANGES}
              value="28d"
            />
          </div>
        }
        description="Confirmed bookings, month to date"
        id="rev-h"
        title="Revenue"
      />
      <SectionBody>
        <div className="mb-3 flex flex-wrap gap-x-7 gap-y-3">
          <div>
            <div className="text-[12.5px] text-muted-foreground">
              {periods.thisMonth} so far
            </div>
            <div className="font-heading text-2xl font-semibold">
              {formatPrice(pulse.revenue)}
            </div>
          </div>
          <div>
            <div className="text-[12.5px] text-muted-foreground">
              {periods.lastMonth}, same days
            </div>
            <div className="font-heading text-2xl font-semibold text-muted-foreground">
              {formatPrice(pulse.previousRevenue)}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-4 self-end">
            <LegendItem swatch="bg-primary">This month</LegendItem>
            <LegendItem swatch="bg-subtle">Last month</LegendItem>
          </div>
        </div>
        <PulseChart pulse={pulse} />
      </SectionBody>
    </SectionCard>
  )
}

export { RevenueChartCard }
