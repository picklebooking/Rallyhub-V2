import type { VenuePlayer } from "@workspace/shared"

import { Skeleton } from "@workspace/ui/components/skeleton"

import { TD_CLASS, TH_CLASS } from "@/components/venue-admin/ui"
import { formatPrice } from "@/lib/booking/money"

const COLUMNS = [
  { label: "Player", numeric: false },
  { label: "Contact", numeric: false },
  { label: "Bookings", numeric: true },
  { label: "Total booked", numeric: true },
  { label: "Last visit", numeric: false },
] as const

function lastVisit(value: string | null, timezone: string): string {
  if (!value) return "Not yet"
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: timezone,
  }).format(new Date(value))
}

function PlayersTable({
  players,
  timezone,
  isLoading,
  emptyMessage,
}: {
  players: VenuePlayer[]
  timezone: string
  isLoading: boolean
  emptyMessage: string
}): React.JSX.Element {
  return (
    <table className="w-full min-w-[680px] border-collapse">
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th
              className={`${TH_CLASS} ${column.numeric ? "text-right" : ""}`}
              key={column.label}
            >
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {isLoading ? (
          [0, 1, 2].map((row) => (
            <tr key={row}>
              <td className={TD_CLASS} colSpan={COLUMNS.length}>
                <Skeleton className="h-5 w-full" />
              </td>
            </tr>
          ))
        ) : players.length === 0 ? (
          <tr>
            <td
              className={`${TD_CLASS} border-b-0 py-10 text-center text-muted-foreground`}
              colSpan={COLUMNS.length}
            >
              {emptyMessage}
            </td>
          </tr>
        ) : (
          players.map((player) => (
            <tr key={player.key}>
              <td className={`${TD_CLASS} font-semibold`}>{player.name}</td>
              <td className={`${TD_CLASS} text-muted-foreground`}>
                {player.contact ?? "—"}
              </td>
              <td className={`${TD_CLASS} text-right tabular-nums`}>
                {player.bookings}
              </td>
              <td className={`${TD_CLASS} text-right tabular-nums`}>
                {formatPrice(player.totalBooked)}
              </td>
              <td className={TD_CLASS}>
                {lastVisit(player.lastVisit, timezone)}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  )
}

export { PlayersTable }
