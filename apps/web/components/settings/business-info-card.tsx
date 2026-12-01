import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"

import { INPUT_CLASS } from "@/components/settings/profile-card"
import {
  ComingSoon,
  FormField,
  SectionBody,
  SectionCard,
  SectionFooter,
  SectionHeader,
} from "@/components/venue-admin/ui"

type BusinessFieldProps = { id: string; label: string; hint?: string }

function BusinessField({ id, label, hint }: BusinessFieldProps): React.JSX.Element {
  return (
    <FormField hint={hint} htmlFor={id} label={label}>
      <ComingSoon block>
        <Input aria-disabled="true" className={INPUT_CLASS} disabled id={id} />
      </ComingSoon>
    </FormField>
  )
}

/** Legal and invoicing details. No backend yet, so fields and save are unbacked. */
function BusinessInfoCard(): React.JSX.Element {
  return (
    <SectionCard aria-labelledby="bi-h" id="business">
      <SectionHeader
        description="Your registered business details. Not shown to players."
        id="bi-h"
        title="Business information"
      />
      <SectionBody className="flex flex-col gap-[18px]">
        <div className="grid gap-4 md:grid-cols-2">
          <BusinessField id="business-company" label="Company name" />
          <BusinessField id="business-trade-name" label="Trade name" />
        </div>
        <BusinessField
          hint="Used on your remittance invoices."
          id="business-tin"
          label="Tax ID (TIN)"
        />
        <BusinessField id="business-address" label="Business address" />
      </SectionBody>
      <SectionFooter>
        <span className="text-[12.5px] text-muted-foreground">
          Changes apply to this venue only.
        </span>
        <ComingSoon>
          <Button aria-disabled="true" className="h-9 rounded-lg" disabled type="button">
            Save business details
          </Button>
        </ComingSoon>
      </SectionFooter>
    </SectionCard>
  )
}

export { BusinessInfoCard }
