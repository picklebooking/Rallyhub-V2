import type { VenueOpenPlayGame } from "@workspace/shared"
import { Link as LinkIcon, Users } from "lucide-react"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { OpenPlayRowActions } from "@/components/venue-admin/open-play/open-play-row-actions"
import { copyGameLink } from "@/lib/open-play/copy-game-link"
import { hasStarted } from "@/lib/venue-admin/open-play-view"
import {
  fillNudge,
  formatGameDay,
  formatGameTimes,
  gameStatus,
  isPast,
  STATUS_CHIP,
} from "@/components/venue-admin/open-play/open-play-model"
import {
  ComingSoon,
  AvatarInitials,
  ProgressBar,
  StatusChip,
  TD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from "@/components/venue-admin/ui"
import { localDate } from "@/lib/venue-admin/dashboard-view"
import { fillPercent } from "@/lib/venue-admin/open-play-view"

type OpenPlayTableProps = {
  games: VenueOpenPlayGame[]
  timezone: string | undefined
  now: Date | null
  isLoading: boolean
  emptyMessage: string
  pendingBookingId: string | undefined
  onSetVisibility: (bookingId: string, isPublic: boolean) => void
  onCancel: (game: VenueOpenPlayGame) => void
}

const COLUMN_COUNT = 8

function GameRow({
  game,
  timezone,
  now,
  busy,
  onSetVisibility,
  onCancel,
}: {
  game: VenueOpenPlayGame
  timezone: string
  now: Date | null
  busy: boolean
  onSetVisibility: (bookingId: string, isPublic: boolean) => void
  onCancel: (game: VenueOpenPlayGame) => void
}): React.JSX.Element {
  const status = gameStatus(game, now)
  const chip = STATUS_CHIP[status]
  const day = formatGameDay(localDate(new Date(game.start), timezone))
  const times = formatGameTimes(game.start, game.end, timezone)
  const host = game.hostName ?? "Unknown host"
  const percent = fillPercent(game.confirmedSeats, game.capacity)
  const nudge = fillNudge(game, now)
  return (
    <tr className={TR_CLASS}>
      <td className={TD_CLASS}>
        <b className="block leading-tight font-semibold whitespace-nowrap">
          {day}, {times}
        </b>
        <span className="text-[12.5px] text-muted-foreground">
          {game.court.name}
        </span>
      </td>
      <td className={TD_CLASS}>
        <div className="flex min-w-0 items-center gap-2.5">
          <AvatarInitials name={game.hostName ?? "?"} />
          <span className="font-medium">{host}</span>
        </div>
      </td>
      <td className={`${TD_CLASS} text-muted-foreground`}>—</td>
      <td className={TD_CLASS}>
        <div className="flex items-center gap-2.5">
          <ProgressBar
            className="min-w-16 flex-1"
            label={`${game.confirmedSeats} of ${game.capacity} seats filled`}
            tone={status === "needs" ? "warn" : "ok"}
            value={percent}
          />
          <b className="text-[12.5px] font-semibold whitespace-nowrap tabular-nums">
            {game.confirmedSeats} / {game.capacity}
          </b>
        </div>
        {nudge ? (
          <span
            className={`mt-1 block text-xs font-medium ${nudge.tone === "warn" ? "text-warn" : "text-ok"}`}
          >
            {nudge.text}
          </span>
        ) : null}
      </td>
      <td className={`${TD_CLASS} text-right text-muted-foreground`}>—</td>
      <td className={TD_CLASS}>
        <StatusChip noDot>
          {game.isPublic ? (
            <Users aria-hidden="true" className="size-[15px]" />
          ) : (
            <LinkIcon aria-hidden="true" className="size-[15px]" />
          )}
          {game.isPublic ? "Public" : "Link only"}
        </StatusChip>
      </td>
      <td className={TD_CLASS}>
        <StatusChip tone={chip.tone}>{chip.label}</StatusChip>
      </td>
      <td className={TD_CLASS}>
        <OpenPlayRowActions
          busy={busy}
          gameLabel={`${host} on ${day}`}
          onCancel={() => onCancel(game)}
          isPublic={game.isPublic}
          onSetVisibility={(isPublic) =>
            onSetVisibility(game.bookingId, isPublic)
          }
          past={isPast(game, now)}
          started={hasStarted(game.start, now)}
          onCopyLink={() => void copyGameLink(game.bookingId)}
        />
      </td>
    </tr>
  )
}

function OpenPlayTable({
  games,
  timezone,
  now,
  isLoading,
  emptyMessage,
  pendingBookingId,
  onSetVisibility,
  onCancel,
}: OpenPlayTableProps): React.JSX.Element {
  return (
    <table className="w-full min-w-[980px] border-collapse">
      <thead>
        <tr>
          <th className={TH_CLASS}>Game</th>
          <th className={TH_CLASS}>Host</th>
          <th className={TH_CLASS}>
            <ComingSoon>Level</ComingSoon>
          </th>
          <th className={`${TH_CLASS} w-[240px]`}>Seats</th>
          <th className={`${TH_CLASS} text-right`}>
            <ComingSoon>Per player</ComingSoon>
          </th>
          <th className={TH_CLASS}>Visibility</th>
          <th className={TH_CLASS}>Status</th>
          <th className={`${TH_CLASS} w-12`}>
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {isLoading || !timezone ? (
          Array.from({ length: 5 }, (_, i) => (
            <tr className={TR_CLASS} key={i}>
              <td className={TD_CLASS} colSpan={COLUMN_COUNT}>
                <Skeleton className="h-8 w-full" />
              </td>
            </tr>
          ))
        ) : games.length === 0 ? (
          <tr>
            <td
              className={`${TD_CLASS} border-b-0 py-10 text-center text-muted-foreground`}
              colSpan={COLUMN_COUNT}
            >
              {emptyMessage}
            </td>
          </tr>
        ) : (
          games.map((game) => (
            <GameRow
              busy={pendingBookingId === game.bookingId}
              game={game}
              key={game.bookingId}
              now={now}
              onCancel={onCancel}
              onSetVisibility={onSetVisibility}
              timezone={timezone}
            />
          ))
        )}
      </tbody>
    </table>
  )
}

export { OpenPlayTable }
