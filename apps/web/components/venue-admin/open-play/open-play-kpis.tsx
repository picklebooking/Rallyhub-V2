import { CircleCheckBig, Clock, Banknote, Users } from "lucide-react"

import {
  ComingSoon,
  ProgressBar,
  StatCard,
  StatGrid,
} from "@/components/venue-admin/ui"

type OpenPlayKpisProps = {
  games: number | undefined
  previousGames: number | undefined
  filledPercent: number | null | undefined
  takenSeats: number | undefined
  totalSeats: number | undefined
  openSeats: number | undefined
  upcomingGames: number | undefined
}

const fmt = (n: number | undefined): string =>
  n === undefined ? "—" : String(n)

function gamesDelta(
  games: number | undefined,
  previous: number | undefined
): React.JSX.Element {
  if (games === undefined || previous === undefined) {
    return <span>— vs last week</span>
  }
  const diff = games - previous
  const sign = diff > 0 ? "+" : ""
  return (
    <span>
      <span className={diff > 0 ? "font-medium text-ok" : diff < 0 ? "font-medium text-bad" : ""}>
        {sign}
        {diff}
      </span>{" "}
      vs last week
    </span>
  )
}

function OpenPlayKpis({
  games,
  previousGames,
  filledPercent,
  takenSeats,
  totalSeats,
  openSeats,
  upcomingGames,
}: OpenPlayKpisProps): React.JSX.Element {
  const filled = filledPercent ?? null
  return (
    <StatGrid label="This week">
      <StatCard
        footnote={gamesDelta(games, previousGames)}
        icon={<Users />}
        label="Games this week"
        tone="info"
        value={fmt(games)}
      />
      <StatCard
        icon={<CircleCheckBig />}
        label="Seats filled"
        tone="ok"
        value={filled === null ? "—" : `${filled}%`}
      >
        <div className="flex flex-col gap-1.5">
          <ProgressBar
            label="Seats filled"
            tone="ok"
            value={filled ?? 0}
          />
          <div className="text-[12.5px] text-muted-foreground">
            {takenSeats === undefined || totalSeats === undefined
              ? "—"
              : `${takenSeats} of ${totalSeats} seats`}
          </div>
        </div>
      </StatCard>
      <StatCard
        footnote={
          upcomingGames === undefined
            ? "—"
            : `Across ${upcomingGames} upcoming ${upcomingGames === 1 ? "game" : "games"}`
        }
        icon={<Clock />}
        label="Open seats"
        tone="warn"
        value={fmt(openSeats)}
      />
      <ComingSoon block className="[&>*]:flex-1">
        <StatCard
          footnote="At — per seat"
          icon={<Banknote />}
          label="Seat revenue"
          value="—"
        />
      </ComingSoon>
    </StatGrid>
  )
}

export { OpenPlayKpis }
