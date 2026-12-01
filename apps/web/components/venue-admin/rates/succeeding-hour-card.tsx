"use client"

import { RateInput } from "@/components/venue-admin/rates/rate-input"
import {
  ComingSoon,
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
  ToggleRow,
} from "@/components/venue-admin/ui"

const noop = (): void => undefined

/** A different rate from the second hour onward. Not backed yet. */
function SucceedingHourCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="succ-h">
      <SectionHeader id="succ-h" title="Longer bookings" />
      <SectionBody className="flex flex-col gap-3">
        <ToggleRow
          checked={false}
          className="py-0"
          comingSoon
          description="Charge a different rate from the 2nd hour onward."
          onCheckedChange={noop}
          title="Succeeding-hour pricing"
        />
        <FormField htmlFor="rate-succeeding" label="Rate from the 2nd hour">
          <ComingSoon className="self-start">
            <RateInput
              aria-disabled="true"
              disabled
              id="rate-succeeding"
              placeholder="—"
              readOnly
              value=""
            />
          </ComingSoon>
        </FormField>
      </SectionBody>
    </SectionCard>
  )
}

export { SucceedingHourCard }
