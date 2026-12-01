import { Calendar, Check, CircleCheckBig, Clock } from "lucide-react"

import {
  ComingSoon,
  StatCard,
  StatGrid,
} from "@/components/venue-admin/ui"

type BookingsKpisProps = {
  confirmedThisMonth: number | undefined
  today: number | undefined
  notYetPaid: number | undefined
  toVerify: number | undefined
}

const fmt = (n: number | undefined): string =>
  n === undefined ? "—" : String(n)

function BookingsKpis({
  confirmedThisMonth,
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
      <ComingSoon block className="[&>*]:flex-1">
        <StatCard
          footnote="Slot already ended"
          icon={<Check />}
          label="Completed"
          tone="info"
          value="—"
        />
      </ComingSoon>
    </StatGrid>
  )
}

export { BookingsKpis }
