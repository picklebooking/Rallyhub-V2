"use client"

import {
  Select,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import {
  ComingSoon,
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
  ToggleRow,
} from "@/components/venue-admin/ui"

const noop = (): void => undefined

/** Hold duration, require-proof and notify-staff have no backend yet: disabled preview. */
function CheckingRulesCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="rl-h">
      <SectionHeader id="rl-h" title="Checking rules" />
      <SectionBody className="flex flex-col gap-4">
        <FormField
          hint="After this, the slot is released to other players."
          htmlFor="hold-duration"
          label="Hold unpaid slots for"
        >
          <ComingSoon block>
            <Select disabled>
              <SelectTrigger
                aria-disabled="true"
                className="h-[38px] w-full rounded-lg"
                id="hold-duration"
              >
                <SelectValue placeholder="—" />
              </SelectTrigger>
            </Select>
          </ComingSoon>
        </FormField>
        <ToggleRow
          checked={false}
          className="py-0"
          comingSoon
          description="Players must attach a screenshot before submitting."
          onCheckedChange={noop}
          title="Require proof of payment"
        />
        <ToggleRow
          checked={false}
          className="py-0"
          comingSoon
          description="Sends a bell notification and an email."
          onCheckedChange={noop}
          title="Notify staff of new proofs"
        />
      </SectionBody>
    </SectionCard>
  )
}

export { CheckingRulesCard }
