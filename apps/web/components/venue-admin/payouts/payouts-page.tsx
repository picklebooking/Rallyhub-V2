"use client"

import { RefreshCw } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { BTN_OUTLINE } from "@/components/venue-admin/payments/button-styles"
import { AdjustmentsCard } from "@/components/venue-admin/payouts/adjustments-card"
import { FeesMonthCard } from "@/components/venue-admin/payouts/fees-month-card"
import { PayoutAccountCard } from "@/components/venue-admin/payouts/payout-account-card"
import { RemittanceHistoryCard } from "@/components/venue-admin/payouts/remittance-history-card"
import { useSelectedVenue } from "@/components/venue-admin/shell/use-selected-venue"
import { ComingSoon, PageHeader } from "@/components/venue-admin/ui"

function PayoutsPage(): React.JSX.Element {
  const { venue, isPending } = useSelectedVenue()

  return (
    <>
      <PageHeader
        actions={
          <ComingSoon>
            <Button
              aria-disabled="true"
              className={BTN_OUTLINE}
              disabled
              type="button"
              variant="outline"
            >
              <RefreshCw className="size-4" />
              Refresh
            </Button>
          </ComingSoon>
        }
        description="Platform fees owed, remittance history and where your online payments settle."
        eyebrow={
          isPending ? <Skeleton className="h-4 w-32" /> : (venue?.name ?? "Money")
        }
        title="Payouts and fees"
      />

      <FeesMonthCard />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RemittanceHistoryCard />
        <PayoutAccountCard />
      </div>

      <AdjustmentsCard />
    </>
  )
}

export { PayoutsPage }
