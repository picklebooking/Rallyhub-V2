"use client"

import { Button } from "@workspace/ui/components/button"

import {
  ComingSoon,
  SectionBody,
  SectionCard,
  SectionFooter,
  SectionHeader,
  SegmentedControl,
} from "@/components/venue-admin/ui"

type PricingMode = "dynamic" | "static"

const MODES = [
  { value: "dynamic", label: "Dynamic", disabled: true },
  { value: "static", label: "Static", disabled: true },
] as const satisfies readonly {
  value: PricingMode
  label: string
  disabled: boolean
}[]

/** Member price per time range. Empty until a category exists to price. */
function DiscountedPricingCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="discounted-pricing">
      <SectionHeader
        actions={
          <SegmentedControl<PricingMode>
            label="Pricing mode"
            onChange={() => undefined}
            options={MODES}
            value="dynamic"
          />
        }
        description="Set a price per time range. Defaults to your regular schedule."
        id="discounted-pricing"
        title="Discounted pricing"
      />
      <SectionBody>
        <p className="text-sm text-muted-foreground">
          Add a category first. Its time ranges then appear here next to your
          regular rates.
        </p>
      </SectionBody>
      <SectionFooter>
        <span className="text-[12.5px] text-muted-foreground">
          Changes apply to bookings made with a code from this category.
        </span>
        <ComingSoon>
          <Button
            aria-disabled="true"
            className="h-9 rounded-lg px-3.5 text-[13px] font-medium"
            disabled
            type="button"
          >
            Save pricing
          </Button>
        </ComingSoon>
      </SectionFooter>
    </SectionCard>
  )
}

export { DiscountedPricingCard }
