import { PayoutsEmpty } from "@/components/venue-admin/payouts/payouts-empty"
import {
  ComingSoon,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

/** Credits and corrections to fees. Nothing is backed yet, so it is an empty state. */
function AdjustmentsCard(): React.JSX.Element {
  return (
    <ComingSoon block className="rounded-xl">
      <SectionCard aria-labelledby="adjustments-title" className="w-full">
        <SectionHeader
          description="Credits and corrections to your fees."
          id="adjustments-title"
          title="Adjustments"
        />
        <PayoutsEmpty
          description="Anything we change on a fee shows up here."
          title="No adjustments"
        />
      </SectionCard>
    </ComingSoon>
  )
}

export { AdjustmentsCard }
