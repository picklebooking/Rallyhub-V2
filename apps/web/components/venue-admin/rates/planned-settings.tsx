import { DiscountRangesCard } from "@/components/venue-admin/rates/discount-ranges-card"
import { DurationRulesCard } from "@/components/venue-admin/rates/duration-rules-card"
import { PricingStrategyCard } from "@/components/venue-admin/rates/pricing-strategy-card"
import { SlotHoldCard } from "@/components/venue-admin/rates/slot-hold-card"
import { SucceedingHourCard } from "@/components/venue-admin/rates/succeeding-hour-card"

/**
 * Designed rates settings with no backend yet. Kept outside the rates form so
 * nothing here can reach a save. Uses the editor's column so cards line up.
 */
function PlannedSettings(): React.JSX.Element {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,320px)] items-start gap-5 max-[900px]:grid-cols-1">
      <div className="flex flex-col gap-5">
        <SlotHoldCard />
        <DurationRulesCard />
        <PricingStrategyCard />
        <SucceedingHourCard />
        <DiscountRangesCard />
      </div>
    </div>
  )
}

export { PlannedSettings }
