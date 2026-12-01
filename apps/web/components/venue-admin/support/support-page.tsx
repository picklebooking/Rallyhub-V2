"use client"

import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { SupportHero } from "@/components/venue-admin/support/support-hero"
import { SupportToolbar } from "@/components/venue-admin/support/support-toolbar"
import { TicketsTable } from "@/components/venue-admin/support/tickets-table"
import { TableCard, UnderlineTabs } from "@/components/venue-admin/ui"

const TABS = [
  { value: "active", label: "Active" },
  { value: "escalated", label: "Escalated", disabled: true },
  { value: "all", label: "All", disabled: true },
] as const

function SupportPage(): React.JSX.Element {
  const { venue } = useSelectedVenue()

  return (
    <>
      <SupportHero venueName={venue?.name} />

      <TableCard
        header={
          <>
            <SupportToolbar />
            <div className="px-3">
              <UnderlineTabs
                label="Ticket status"
                onChange={() => undefined}
                tabs={TABS}
                value="active"
              />
            </div>
          </>
        }
        label="Support tickets"
      >
        <TicketsTable />
      </TableCard>
    </>
  )
}

export { SupportPage }
