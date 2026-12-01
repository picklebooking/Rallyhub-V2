import type { UseFormReturn } from "react-hook-form"

import { Input } from "@workspace/ui/components/input"

import { INPUT_CLASS } from "@/components/settings/profile-card"
import {
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
  ToggleRow,
} from "@/components/venue-admin/ui"
import type { VenueSettingsValues } from "@/lib/validations/venue-settings"

type LocationCardProps = {
  form: UseFormReturn<VenueSettingsValues>
  timezone: string
}

function LocationCard({ form, timezone }: LocationCardProps): React.JSX.Element {
  const { errors } = form.formState
  return (
    <SectionCard aria-labelledby="lc-h" id="location">
      <SectionHeader
        description="Players use this to find and get to your venue."
        id="lc-h"
        title="Location"
      />
      <SectionBody className="flex flex-col gap-[18px]">
        <FormField error={errors.address?.message} htmlFor="venue-address" label="Street address">
          <Input
            aria-invalid={!!errors.address}
            className={INPUT_CLASS}
            id="venue-address"
            {...form.register("address")}
          />
        </FormField>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField error={errors.city?.message} htmlFor="venue-city" label="City">
            <Input
              aria-invalid={!!errors.city}
              className={INPUT_CLASS}
              id="venue-city"
              {...form.register("city")}
            />
          </FormField>
          <FormField
            hint="Booking times are always shown in this timezone."
            htmlFor="venue-timezone"
            label="Timezone"
          >
            <Input
              className={INPUT_CLASS}
              id="venue-timezone"
              readOnly
              value={timezone}
            />
          </FormField>
        </div>
        <ToggleRow
          checked={false}
          className="items-start py-0"
          comingSoon
          description="For a place name or code you do not want shown to players."
          onCheckedChange={() => undefined}
          title="Use a different Google Maps address"
        />
      </SectionBody>
    </SectionCard>
  )
}

export { LocationCard }
