import { CircleCheckBig, LayoutGrid, TrendingUp, TriangleAlert } from "lucide-react"

import { ComingSoonBadge, StatCard, StatGrid } from "@/components/venue-admin/ui"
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
        footnote={
          <>
            —<ComingSoonBadge />
          </>
        }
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
      <StatCard
        badge={<ComingSoonBadge />}
        footnote="—"
        icon={<TrendingUp aria-hidden="true" />}
        label="Avg weekly utilization"
        tone="info"
        value="—"
      />
    </StatGrid>
  )
}

export { CourtsKpis }
