import { Calendar, Check, CircleCheckBig, Clock } from "lucide-react"

import {
  StatCard,
  StatGrid,
} from "@/components/venue-admin/ui"

type BookingsKpisProps = {
  confirmedThisMonth: number | undefined
  completedThisMonth: number | undefined
  today: number | undefined
  notYetPaid: number | undefined
  toVerify: number | undefined
}

const fmt = (n: number | undefined): string =>
  n === undefined ? "—" : String(n)

function BookingsKpis({
  confirmedThisMonth,
  completedThisMonth,
  today,
  notYetPaid,
  toVerify,
}: BookingsKpisProps): React.JSX.Element {
  return (
    <StatGrid label="Booking totals">
      <StatCard
        footnote="This month"
        icon={<CircleCheckBig />}
        label="Confirmed"
        tone="ok"
        value={fmt(confirmedThisMonth)}
      />
      <StatCard
        footnote={notYetPaid === undefined ? "—" : `${notYetPaid} not yet paid`}
        icon={<Calendar />}
        label="Today"
        value={fmt(today)}
      />
      <StatCard
        footnote="Slots held until proof is reviewed"
        icon={<Clock />}
        label="Awaiting payment"
        tone="warn"
        value={fmt(toVerify)}
      />
      <StatCard
        footnote="Slot already ended, this month"
        icon={<Check />}
        label="Completed"
        tone="info"
        value={fmt(completedThisMonth)}
      />
    </StatGrid>
  )
}

export { BookingsKpis }
