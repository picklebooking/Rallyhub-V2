"use client"

import { Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { EquipmentStats } from "@/components/venue-admin/equipment/equipment-stats"
import { EquipmentTable } from "@/components/venue-admin/equipment/equipment-table"
import { EquipmentToolbar } from "@/components/venue-admin/equipment/equipment-toolbar"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { ComingSoon, PageHeader, TableCard } from "@/components/venue-admin/ui"

/** Equipment players can rent at checkout. No backend yet: structure and empty states only. */
function EquipmentPage(): React.JSX.Element {
  const { venue } = useSelectedVenue()

  return (
    <>
      <PageHeader
        actions={
          <ComingSoon>
            <Button
              aria-disabled="true"
              className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
              disabled
              type="button"
            >
              <Plus className="size-4" />
              Add equipment
            </Button>
          </ComingSoon>
        }
        description="Items players can add to a booking at checkout."
        eyebrow={venue?.name}
        title="Equipment rental"
      />

      <EquipmentStats />

      <TableCard header={<EquipmentToolbar />} label="Equipment">
        <EquipmentTable />
      </TableCard>
    </>
  )
}

export { EquipmentPage }
