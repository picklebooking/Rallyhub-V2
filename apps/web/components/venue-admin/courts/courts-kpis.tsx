import { CircleCheckBig, LayoutGrid, TrendingUp, TriangleAlert } from "lucide-react"

import { ComingSoon, StatCard, StatGrid } from "@/components/venue-admin/ui"
import type { CourtCounts } from "@/components/venue-admin/courts/court-model"

type CourtsKpisProps = {
  counts: CourtCounts | null
}

function CourtsKpis({ counts }: CourtsKpisProps): React.JSX.Element {
  const maintenanceNote = !counts
    ? "—"
    : counts.maintenance === 0
      ? "None right now"
      : counts.maintenanceNames.join(", ")

  return (
    <StatGrid label="Court summary">
      <StatCard
        footnote="—"
        icon={<LayoutGrid aria-hidden="true" />}
        label="Total courts"
        value={counts?.total ?? "—"}
      />
      <StatCard
        footnote="Visible on your public page"
        icon={<CircleCheckBig aria-hidden="true" />}
        label="Bookable now"
        tone="ok"
        value={counts?.bookable ?? "—"}
      />
      <StatCard
        footnote={maintenanceNote}
        icon={<TriangleAlert aria-hidden="true" />}
        label="Under maintenance"
        tone="warn"
        value={counts?.maintenance ?? "—"}
      />
      <ComingSoon block className="[&>*]:flex-1">
        <StatCard
          footnote="—"
          icon={<TrendingUp aria-hidden="true" />}
          label="Avg weekly utilization"
          tone="info"
          value="—"
        />
      </ComingSoon>
    </StatGrid>
  )
}

export { CourtsKpis }
