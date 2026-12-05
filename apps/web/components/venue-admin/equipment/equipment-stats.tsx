import type { EquipmentStats as EquipmentStatsData } from "@workspace/shared"
import { Banknote, Package, PackageCheck } from "lucide-react"

import { StatCard, StatGrid } from "@/components/venue-admin/ui"
import { formatPrice } from "@/lib/booking/money"

/** Equipment KPIs. Shows "—" while the catalog loads or fails. */
function EquipmentStats({
  stats,
}: {
  stats: EquipmentStatsData | undefined
}): React.JSX.Element {
  return (
    <StatGrid label="Equipment totals">
      <StatCard
        footnote="Listed for rent"
        icon={<Package />}
        label="Total items"
        value={stats ? stats.totalItems.toLocaleString("en-PH") : "—"}
      />
      <StatCard
        footnote="On bookings that overlap today"
        icon={<PackageCheck />}
        label="Units out today"
        tone="ok"
        value={stats ? stats.unitsOutToday.toLocaleString("en-PH") : "—"}
      />
      <StatCard
        footnote="Confirmed bookings only"
        icon={<Banknote />}
        label="Rental revenue this month"
        tone="info"
        value={stats ? formatPrice(stats.revenueThisMonth) : "—"}
      />
    </StatGrid>
  )
}

export { EquipmentStats }
