import { Banknote, Package, PackageCheck } from "lucide-react"

import { StatCard, StatGrid } from "@/components/venue-admin/ui"

/** Equipment KPIs. Values stay "—" until an equipment endpoint exists. */
function EquipmentStats(): React.JSX.Element {
  return (
    <StatGrid label="Equipment totals">
      <StatCard
        footnote="Listed for rent"
        icon={<Package />}
        label="Total items"
        value="—"
      />
      <StatCard
        footnote="Shown at checkout"
        icon={<PackageCheck />}
        label="Active"
        tone="ok"
        value="—"
      />
      <StatCard
        footnote="From equipment rentals"
        icon={<Banknote />}
        label="Rental revenue this month"
        tone="info"
        value="—"
      />
    </StatGrid>
  )
}

export { EquipmentStats }
