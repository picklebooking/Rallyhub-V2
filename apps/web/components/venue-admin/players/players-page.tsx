"use client"

import { useState } from "react"
import type { PlayersTab } from "@workspace/shared"
import { Download } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { BookingsPager } from "@/components/venue-admin/bookings/bookings-pager"
import { PlayersStats } from "@/components/venue-admin/players/players-stats"
import { PlayersTable } from "@/components/venue-admin/players/players-table"
import { PlayersToolbar } from "@/components/venue-admin/players/players-toolbar"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import {
  PageHeader,
  PaginationBar,
  TableCard,
} from "@/components/venue-admin/ui"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import {
  useExportPlayers,
  useVenuePlayers,
} from "@/hooks/venue-admin/use-venue-players"
import { getApiErrorMessage } from "@/lib/api/api-error"

const PAGE_SIZE = 20

/** Everyone who has booked at one venue, built from its confirmed bookings. */
function VenuePlayersView({
  venueId,
  venueName,
}: {
  venueId: string | undefined
  venueName: string | undefined
}): React.JSX.Element {
  const [tab, setTab] = useState<PlayersTab>("all")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const term = useDebouncedValue(search.trim())
  const filters = { tab, ...(term ? { search: term } : {}) }
  const query = useVenuePlayers(venueId, {
    ...filters,
    page,
    pageSize: PAGE_SIZE,
  })
  const exportPlayers = useExportPlayers(venueId)
  const data = query.data
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <>
      <PageHeader
        actions={
          <Button
            className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
            disabled={!data || data.total === 0}
            isLoading={exportPlayers.isPending}
            onClick={() => exportPlayers.mutate(filters)}
            type="button"
            variant="outline"
          >
            <Download className="size-4" />
            Export CSV
          </Button>
        }
        description="Everyone who has booked at this venue."
        eyebrow={venueName}
        title="Players"
      />

      <PlayersStats stats={data?.stats} />

      <TableCard
        footer={
          <PaginationBar
            summary={
              data
                ? `${data.total} ${data.total === 1 ? "player" : "players"}`
                : "Loading players"
            }
          >
            {pages > 1 ? (
              <BookingsPager onPage={setPage} page={page} pages={pages} />
            ) : null}
          </PaginationBar>
        }
        header={
          <PlayersToolbar
            onSearch={(value) => {
              setSearch(value)
              setPage(1)
            }}
            onTab={(value) => {
              setTab(value)
              setPage(1)
            }}
            search={search}
            tab={tab}
          />
        }
        label="Players"
      >
        {query.isError ? (
          <div className="space-y-3 p-5" role="alert">
            <p className="text-sm text-bad">
              {getApiErrorMessage(query.error, "Couldn’t load players.")}
            </p>
            <Button
              onClick={() => void query.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : (
          <PlayersTable
            emptyMessage={
              term || tab !== "all"
                ? "No players match this view."
                : "No players yet. They appear after their first confirmed booking."
            }
            isLoading={query.isPending}
            players={data?.players ?? []}
            timezone={data?.timezone ?? "Asia/Manila"}
          />
        )}
      </TableCard>
    </>
  )
}

function PlayersPage(): React.JSX.Element {
  const { venue } = useSelectedVenue()
  // Keyed by venue so tab, search and page reset when the venue changes.
  return (
    <VenuePlayersView
      key={venue?.id ?? "none"}
      venueId={venue?.id}
      venueName={venue?.name}
    />
  )
}

export { PlayersPage }
