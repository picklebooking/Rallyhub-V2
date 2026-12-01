"use client"

import { Banknote, CircleCheckBig, Clock, TrendingUp } from "lucide-react"

import { ComingSoon, StatCard, StatGrid } from "@/components/venue-admin/ui"
import {
  confirmedOn,
  minutesSince,
  totalOf,
} from "@/components/venue-admin/payments/payments-view"
import { useNow } from "@/hooks/venue-admin/use-now"
import { useVenueBookings } from "@/hooks/venue-admin/use-venue-bookings"
import { useVenuePulse } from "@/hooks/venue-admin/use-venue-pulse"
import { formatPrice } from "@/lib/booking/money"
import { formatWait } from "@/lib/venue-admin/dashboard-view"

const RECENT = { page: 1, pageSize: 100 } as const

function PaymentsKpis({ venueId }: { venueId: string }): React.JSX.Element {
  const now = useNow()
  const pulse = useVenuePulse(venueId)
  const submitted = useVenueBookings(venueId, {
    status: "PAYMENT_SUBMITTED",
    ...RECENT,
  })
  const confirmed = useVenueBookings(venueId, {
    status: "CONFIRMED",
    ...RECENT,
  })

  const waiting = submitted.data?.reservations ?? []
  const oldest = waiting.reduce<number | null>((min, row) => {
    const at = row.submittedAt ? Date.parse(row.submittedAt) : NaN
    return Number.isFinite(at) && (min === null || at < min) ? at : min
  }, null)
  const oldestMinutes =
    oldest !== null && now ? minutesSince(new Date(oldest).toISOString(), now) : null

  const today = pulse.data
    ? confirmedOn(confirmed.data?.reservations ?? [], pulse.data.date)
    : null
  const delta = pulse.data?.deltaPercent ?? null

  return (
    <StatGrid label="Payments at a glance">
      <StatCard
        footnote={
          delta === null ? (
            "—"
          ) : (
            <>
              <span className={delta >= 0 ? "text-ok" : "text-bad"}>
                {delta >= 0 ? "+" : ""}
                {delta}%
              </span>{" "}
              vs last month
            </>
          )
        }
        icon={<Banknote />}
        label="Confirmed revenue this month"
        tone="ok"
        value={pulse.data ? formatPrice(pulse.data.revenue) : "—"}
      />
      <StatCard
        footnote={
          !submitted.data
            ? "—"
            : waiting.length === 0
              ? "Nothing waiting"
              : `${submitted.data.total} ${submitted.data.total === 1 ? "proof" : "proofs"}${oldestMinutes === null ? "" : `, oldest ${formatWait(oldestMinutes)}`}`
        }
        icon={<Clock />}
        label="Awaiting review"
        tone="warn"
        value={submitted.data ? formatPrice(totalOf(waiting)) : "—"}
      />
      <StatCard
        footnote={today ? `${formatPrice(totalOf(today))} confirmed` : "—"}
        icon={<CircleCheckBig />}
        label="Verified today"
        tone="info"
        value={today ? String(today.length) : "—"}
      />
      <ComingSoon block className="[&>*]:w-full">
        <StatCard
          footnote="—"
          icon={<TrendingUp />}
          label="Refunded"
          tone="bad"
          value="—"
        />
      </ComingSoon>
    </StatGrid>
  )
}

export { PaymentsKpis }
