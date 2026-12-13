"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import type { VenueOpenPlayGame } from "@workspace/shared"
import { Link as LinkIcon, Plus } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"

import { CancelGameDialog } from "@/components/venue-admin/open-play/cancel-game-dialog"
import { CancelledGamesTable } from "@/components/venue-admin/open-play/cancelled-games-table"
import { CreateGameDialog } from "@/components/venue-admin/open-play/create-game-dialog"
import { OpenPlayKpis } from "@/components/venue-admin/open-play/open-play-kpis"
import {
  inTab,
  matchesSearch,
  matchesVisibility,
  openSeats,
  seatsFilledPercent,
  tabCounts,
  weekHeading,
  type GameTab,
  type VisibilityFilter,
} from "@/components/venue-admin/open-play/open-play-model"
import { OpenPlayTable } from "@/components/venue-admin/open-play/open-play-table"
import { OpenPlayToolbar } from "@/components/venue-admin/open-play/open-play-toolbar"
import { OpenPlayWeekNav } from "@/components/venue-admin/open-play/open-play-week-nav"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import {
  PageHeader,
  PaginationBar,
  TableCard,
  UnderlineTabs,
} from "@/components/venue-admin/ui"
import { useBookingSettings } from "@/hooks/venue-admin/use-booking-settings"
import { useNow } from "@/hooks/venue-admin/use-now"
import {
  useSetOpenPlayVisibility,
  useVenueOpenPlay,
} from "@/hooks/venue-admin/use-venue-open-play"
import { useCourts } from "@/hooks/venue-admin/use-courts"
import { getApiErrorMessage } from "@/lib/api/api-error"
import { weekRange } from "@/lib/venue-admin/calendar-view"
import { weekAnchor } from "@/lib/venue-admin/open-play-view"
import { shiftDate } from "@/lib/venue-admin/dashboard-view"
import { withVenueParam } from "@/lib/venue-admin/selected-venue"

async function copyPublicLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}/open-play`)
    toast.success("Public games link copied")
  } catch {
    toast.error("Couldn’t copy the link.")
  }
}

/** Keyed by venue, so an open dialog never carries over to another one. */
function OpenPlayPage(): React.JSX.Element {
  const { venue } = useSelectedVenue()
  return <OpenPlayContent key={venue?.id ?? ""} />
}

function OpenPlayContent(): React.JSX.Element {
  const { venue, venues, isPending: venuePending } = useSelectedVenue()
  const params = useSearchParams()
  const now = useNow()
  const settings = useBookingSettings(venue?.id ?? "")
  const range = weekRange(
    weekAnchor(params.get("week"), now ?? new Date(), settings.data?.timezone)
  )
  const query = useVenueOpenPlay(venue?.id, range.from, range.to)
  const previous = useVenueOpenPlay(
    venue?.id,
    shiftDate(range.from, -7),
    shiftDate(range.to, -7)
  )
  const visibility = useSetOpenPlayVisibility(venue?.id)
  const data = query.data
  const courts = useCourts(venue?.id)
  const activeCourts = (courts.data ?? [])
    .filter((court) => court.status === "ACTIVE")
    .map((court) => ({ courtId: court.id, name: court.name }))
  const [creating, setCreating] = useState(false)
  const [cancelling, setCancelling] = useState<VenueOpenPlayGame | null>(null)

  const [search, setSearch] = useState("")
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>("all")
  const [tab, setTab] = useState<GameTab | "cancelled">("upcoming")

  const link = (week: string): string =>
    withVenueParam(
      `/venue-admin/open-play?week=${week}`,
      venue?.id,
      venues.length
    )
  const games = data?.games ?? []
  const counts = tabCounts(games, now)
  const upcoming = games.filter((game) => inTab(game, "upcoming", now))
  const visible = games.filter(
    (game) =>
      tab !== "cancelled" &&
      inTab(game, tab, now) &&
      matchesSearch(game, search) &&
      matchesVisibility(game, visibilityFilter)
  )
  const filtered = search.trim() !== "" || visibilityFilter !== "all"
  const taken = games.reduce((sum, game) => sum + game.confirmedSeats, 0)
  const total = games.reduce((sum, game) => sum + game.capacity, 0)
  const isLoading = venuePending || (query.isPending && !data)

  const tabs = [
    { value: "upcoming", label: "Upcoming", count: data ? counts.upcoming : undefined },
    { value: "needs", label: "Needs players", count: data ? counts.needs : undefined },
    { value: "past", label: "Past", count: data ? counts.past : undefined },
    {
      value: "cancelled",
      label: "Cancelled",
      count: data?.cancelled.length,
    },
  ] as const

  return (
    <>
      <PageHeader
        actions={
          <>
            <OpenPlayWeekNav
              heading={weekHeading(range.from, range.to)}
              nextHref={link(shiftDate(range.from, 7))}
              previousHref={link(shiftDate(range.from, -7))}
            />
            <Button
              className="h-9 gap-2 rounded-lg px-3.5 text-[13px] font-medium"
              disabled={!data || activeCourts.length === 0}
              onClick={() => setCreating(true)}
              type="button"
            >
              <Plus className="size-4" />
              Create game
            </Button>
          </>
        }
        description="Games where players join individual seats. Fill them and the court pays for itself."
        eyebrow="Operate"
        title="Open Play"
      />

      <OpenPlayKpis
        filledPercent={data ? seatsFilledPercent(games) : undefined}
        games={data ? games.length : undefined}
        openSeats={data ? openSeats(upcoming) : undefined}
        previousGames={previous.data?.games.length}
        takenSeats={data ? taken : undefined}
        totalSeats={data ? total : undefined}
        upcomingGames={data ? upcoming.length : undefined}
      />

      <TableCard
        footer={
          data ? (
            <PaginationBar
              summary={`${counts.upcoming} upcoming ${counts.upcoming === 1 ? "game" : "games"} this week`}
            >
              <Button
                className="h-[30px] gap-2 rounded-lg px-2.5 text-xs font-medium"
                onClick={() => void copyPublicLink()}
                type="button"
                variant="outline"
              >
                <LinkIcon className="size-[15px]" />
                Copy public games link
              </Button>
            </PaginationBar>
          ) : null
        }
        header={
          <>
            <OpenPlayToolbar
              onSearchChange={setSearch}
              onVisibilityChange={setVisibilityFilter}
              search={search}
              visibility={visibilityFilter}
            />
            <div className="px-3">
              <UnderlineTabs
                label="Game status"
                onChange={setTab}
                tabs={tabs}
                value={tab}
              />
            </div>
          </>
        }
        label="Open Play games"
      >
        {query.isError && !data ? (
          <div
            className="flex flex-wrap items-center gap-3 px-5 py-6"
            role="alert"
          >
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(query.error, "Couldn’t load Open Play games.")}
            </p>
            <Button
              onClick={() => void query.refetch()}
              type="button"
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : tab === "cancelled" && data ? (
          <CancelledGamesTable
            games={data.cancelled}
            timezone={data.timezone}
          />
        ) : (
          <OpenPlayTable
            emptyMessage={
              filtered
                ? "No games match these filters."
                : games.length === 0
                  ? "No Open Play games this week. Create one, or a player can open seats on a confirmed booking."
                  : "No games in this tab."
            }
            games={visible}
            isLoading={isLoading}
            now={now}
            onCancel={setCancelling}
            onSetVisibility={(bookingId, isPublic) =>
              visibility.mutate({ bookingId, isPublic })
            }
            pendingBookingId={
              visibility.isPending ? visibility.variables?.bookingId : undefined
            }
            timezone={data?.timezone}
          />
        )}
      </TableCard>

      {venue && data ? (
        <>
          <CreateGameDialog
            courts={activeCourts}
            onOpenChange={setCreating}
            open={creating}
            timezone={data.timezone}
            venueId={venue.id}
          />
          <CancelGameDialog
            game={cancelling}
            onClose={() => setCancelling(null)}
            venueId={venue.id}
          />
        </>
      ) : null}
    </>
  )
}

export { OpenPlayPage }
