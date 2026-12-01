"use client"

import { Link2 } from "lucide-react"

import { Button } from "@workspace/ui/components/button"

import { BTN } from "@/components/venue-admin/payments/button-styles"
import { PayoutsEmpty } from "@/components/venue-admin/payouts/payouts-empty"
import {
  ComingSoon,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

/** Where online payments settle. Provider linking has no backend yet. */
function PayoutAccountCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="payout-account-title">
      <SectionHeader
        description="Balances, settlements and payout history."
        id="payout-account-title"
        title="Payout account"
      />
      <PayoutsEmpty
        action={
          <ComingSoon>
            <Button
              aria-disabled="true"
              className={BTN}
              disabled
              type="button"
            >
              <Link2 className="size-4" />
              Link payment provider
            </Button>
          </ComingSoon>
        }
        description="Online payments settle here once a provider is linked."
        title="No payouts yet"
      />
    </SectionCard>
  )
}

export { PayoutAccountCard }
