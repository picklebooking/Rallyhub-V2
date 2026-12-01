import { BookOpen, TrendingUp, UserCheck, Users } from "lucide-react"

import { ComingSoon, StatCard, StatGrid } from "@/components/venue-admin/ui"

/** Player KPIs. Values stay "—" until a players endpoint exists. */
function PlayersStats(): React.JSX.Element {
  return (
    <StatGrid label="Player totals">
      <ComingSoon block>
        <StatCard
          footnote="Unique players who booked"
          icon={<Users />}
          label="Total players"
          value="—"
        />
      </ComingSoon>
      <ComingSoon block>
        <StatCard
          footnote="Confirmed bookings"
          icon={<TrendingUp />}
          label="Revenue from players"
          tone="ok"
          value="—"
        />
      </ComingSoon>
      <ComingSoon block>
        <StatCard
          footnote="Per player"
          icon={<BookOpen />}
          label="Average bookings"
          tone="info"
          value="—"
        />
      </ComingSoon>
      <ComingSoon block>
        <StatCard
          footnote="Six or more bookings"
          icon={<UserCheck />}
          label="Frequent players"
          tone="warn"
          value="—"
        />
      </ComingSoon>
    </StatGrid>
  )
}

export { PlayersStats }
