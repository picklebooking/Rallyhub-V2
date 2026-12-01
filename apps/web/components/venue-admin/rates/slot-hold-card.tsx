import { PlaceholderSelect } from "@/components/venue-admin/rates/placeholder-select"
import {
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"

/**
 * Checkout hold timer. Not backed yet. The booking window itself is the
 * working "Book up to" field in the booking rules card, so it is not repeated.
 */
function SlotHoldCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="hold-h">
      <SectionHeader
        description="How long a slot stays reserved while a player checks out."
        id="hold-h"
        title="Checkout hold"
      />
      <SectionBody>
        <div className="grid grid-cols-1 gap-4 min-[901px]:grid-cols-2">
          <FormField
            hint="The slot is released if checkout isn’t finished in time."
            htmlFor="rule-checkout-hold"
            label="Slot hold timer"
          >
            <PlaceholderSelect id="rule-checkout-hold" label="Slot hold timer" />
          </FormField>
        </div>
      </SectionBody>
    </SectionCard>
  )
}

export { SlotHoldCard }
