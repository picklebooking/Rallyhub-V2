"use client"

import { Download } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BTN_OUTLINE } from "@/components/venue-admin/payments/button-styles"
import { CourtPerformanceCard } from "@/components/venue-admin/revenue/court-performance-card"
import { InternalBookingsCard } from "@/components/venue-admin/revenue/internal-bookings-card"
import { MoneyInCard } from "@/components/venue-admin/revenue/money-in-card"
import { RevenueFlowCard } from "@/components/venue-admin/revenue/revenue-flow-card"
import { RevenuePeriodCards } from "@/components/venue-admin/revenue/revenue-period-cards"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { ComingSoon, PageHeader } from "@/components/venue-admin/ui"

const EXPORTS = ["By booked date", "By play date", "Date range"] as const

function RevenuePage(): React.JSX.Element {
  const { venue, isPending } = useSelectedVenue()

  return (
    <>
      <PageHeader
        actions={EXPORTS.map((label) => (
          <ComingSoon key={label}>
            <Button
              aria-disabled="true"
              className={BTN_OUTLINE}
              disabled
              type="button"
              variant="outline"
            >
              <Download className="size-4" />
              {label}
            </Button>
          </ComingSoon>
        ))}
        description="Money in, money out and what is left, reconciled for the month."
        eyebrow={
          isPending ? <Skeleton className="h-4 w-32" /> : (venue?.name ?? "Money")
        }
        title="Revenue"
      />

      <RevenuePeriodCards />
      <RevenueFlowCard />

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <MoneyInCard />
        <InternalBookingsCard />
        <CourtPerformanceCard venueId={venue?.id} />
      </div>
    </>
  )
}

export { RevenuePage }
