"use client"

import {
  SectionError,
  SectionSkeleton,
} from "@/components/venue-admin/overview/section-state"
import { RevenueBreakdownCard } from "@/components/venue-admin/overview/revenue-breakdown-card"
import { RevenueChartCard } from "@/components/venue-admin/overview/revenue-chart-card"
import { SPLIT } from "@/components/venue-admin/overview/layout"
import { useVenuePulse } from "@/hooks/venue-admin/use-venue-pulse"

/** Revenue chart and breakdown, both fed by the month-to-date pulse. */
function RevenueSection({ venueId }: { venueId: string }): React.JSX.Element {
  const query = useVenuePulse(venueId)

  if (query.isPending)
    return (
      <div className={SPLIT}>
        <SectionSkeleton className="h-80" label="Loading revenue" />
        <SectionSkeleton className="h-80" label="Loading revenue breakdown" />
      </div>
    )
  if (query.isError || !query.data)
    return (
      <SectionError
        error={query.error}
        onRetry={() => void query.refetch()}
        title="We couldn't load revenue"
      />
    )
  return (
    <div className={SPLIT}>
      <RevenueChartCard pulse={query.data} />
      <RevenueBreakdownCard pulse={query.data} />
    </div>
  )
}

export { RevenueSection }
