import type { VenuePlayersResponse } from "@workspace/shared"
import { BookOpen, TrendingUp, UserCheck, Users } from "lucide-react"

import { StatCard, StatGrid } from "@/components/venue-admin/ui"
import { formatPrice } from "@/lib/booking/money"

/** Whole-venue totals; tabs and search don't change them. "—" while loading. */
function PlayersStats({
  stats,
}: {
  stats: VenuePlayersResponse["stats"] | undefined
}): React.JSX.Element {
  return (
    <StatGrid label="Player totals">
      <StatCard
        footnote="Unique players who booked"
        icon={<Users />}
        label="Total players"
        value={stats ? String(stats.totalPlayers) : "—"}
      />
      <StatCard
        footnote="Confirmed bookings, paid or not"
        icon={<TrendingUp />}
        label="Total booked"
        tone="ok"
        value={stats ? formatPrice(stats.totalBooked) : "—"}
      />
      <StatCard
        footnote="Per player"
        icon={<BookOpen />}
        label="Average bookings"
        tone="info"
        value={
          stats
            ? stats.averageBookings.toLocaleString("en-PH", {
                maximumFractionDigits: 1,
              })
            : "—"
        }
      />
      <StatCard
        footnote="4 or more visits in 30 days"
        icon={<UserCheck />}
        label="Frequent players"
        tone="warn"
        value={stats ? String(stats.frequentPlayers) : "—"}
      />
    </StatGrid>
  )
}

export { PlayersStats }
