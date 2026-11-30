"use client"

import {
  Select,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import {
  ComingSoonBadge,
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
          addon={<ComingSoonBadge />}
          hint="After this, the slot is released to other players."
          htmlFor="hold-duration"
          label="Hold unpaid slots for"
        >
          <Select disabled>
            <SelectTrigger
              aria-disabled="true"
              className="h-[38px] w-full rounded-lg"
              id="hold-duration"
            >
              <SelectValue placeholder="—" />
            </SelectTrigger>
          </Select>
        </FormField>
        <ToggleRow
          checked={false}
          className="py-0"
          description="Players must attach a screenshot before submitting."
          disabled
          onCheckedChange={noop}
          title="Require proof of payment"
          titleAddon={<ComingSoonBadge />}
        />
        <ToggleRow
          checked={false}
          className="py-0"
          description="Sends a bell notification and an email."
          disabled
          onCheckedChange={noop}
          title="Notify staff of new proofs"
          titleAddon={<ComingSoonBadge />}
        />
      </SectionBody>
    </SectionCard>
  )
}

export { CheckingRulesCard }
