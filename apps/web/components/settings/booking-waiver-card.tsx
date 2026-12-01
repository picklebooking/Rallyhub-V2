import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"

import {
  ComingSoon,
  FormField,
  SectionBody,
  SectionCard,
  SectionFooter,
  SectionHeader,
} from "@/components/venue-admin/ui"

/** Waiver players accept before confirming a booking. No backend yet. */
function BookingWaiverCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="bw-h" id="waiver">
      <SectionHeader
        description="Players agree to this before they confirm a booking."
        id="bw-h"
        title="Booking waiver"
      />
      <SectionBody>
        <FormField htmlFor="booking-waiver" label="Shown to players before they confirm">
          <ComingSoon block>
            <Textarea
              aria-disabled="true"
              className="min-h-24 rounded-lg"
              disabled
              id="booking-waiver"
            />
          </ComingSoon>
        </FormField>
      </SectionBody>
      <SectionFooter>
        <span className="text-[12.5px] text-muted-foreground">
          Changes apply to this venue only.
        </span>
        <ComingSoon>
          <Button aria-disabled="true" className="h-9 rounded-lg" disabled type="button">
            Save waiver
          </Button>
        </ComingSoon>
      </SectionFooter>
    </SectionCard>
  )
}

export { BookingWaiverCard }
