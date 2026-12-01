"use client"

import { Download } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { PlayersStats } from "@/components/venue-admin/players/players-stats"
import { PlayersTable } from "@/components/venue-admin/players/players-table"
import { PlayersToolbar } from "@/components/venue-admin/players/players-toolbar"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import {
  ComingSoon,
  PageHeader,
  PaginationBar,
  TableCard,
} from "@/components/venue-admin/ui"

/** Player roster for the selected venue. No backend yet: structure and empty states only. */
function PlayersPage(): React.JSX.Element {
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
              variant="outline"
            >
              <Download className="size-4" />
              Export CSV
            </Button>
          </ComingSoon>
        }
        description="Everyone who has booked at this venue."
        eyebrow={venue?.name}
        title="Players"
      />

      <PlayersStats />

      <TableCard
        footer={<PaginationBar summary="Player list coming soon" />}
        header={<PlayersToolbar />}
        label="Players"
      >
        <PlayersTable />
      </TableCard>
    </>
  )
}

export { PlayersPage }
