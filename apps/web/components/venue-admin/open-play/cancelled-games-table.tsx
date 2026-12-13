import type { VenueCancelledGame } from "@workspace/shared"

import {
  formatGameDay,
  formatGameTimes,
} from "@/components/venue-admin/open-play/open-play-model"
import { TD_CLASS, TH_CLASS, TR_CLASS } from "@/components/venue-admin/ui"
import { localDate } from "@/lib/venue-admin/dashboard-view"

function CancelledGamesTable({
  games,
  timezone,
}: {
  games: VenueCancelledGame[]
  timezone: string
}): React.JSX.Element {
  return (
    <table className="w-full min-w-[640px] border-collapse">
      <thead>
        <tr>
          <th className={TH_CLASS}>Game</th>
          <th className={TH_CLASS}>Host</th>
          <th className={TH_CLASS}>Cancelled</th>
        </tr>
      </thead>
      <tbody>
        {games.length === 0 ? (
          <tr>
            <td
              className={`${TD_CLASS} border-b-0 py-10 text-center text-muted-foreground`}
              colSpan={3}
            >
              No cancelled games this week.
            </td>
          </tr>
        ) : (
          games.map((game) => (
            <tr className={TR_CLASS} key={game.bookingId}>
              <td className={TD_CLASS}>
                <b className="block leading-tight font-semibold whitespace-nowrap">
                  {formatGameDay(localDate(new Date(game.start), timezone))},{" "}
                  {formatGameTimes(game.start, game.end, timezone)}
                </b>
                <span className="text-[12.5px] text-muted-foreground">
                  {game.court.name}
                </span>
              </td>
              <td className={TD_CLASS}>{game.hostName ?? "Unknown host"}</td>
              <td className={`${TD_CLASS} text-muted-foreground`}>
                {formatGameDay(localDate(new Date(game.cancelledAt), timezone))}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}

export { CancelledGamesTable }
