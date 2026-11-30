import type { UseFormReturn } from "react-hook-form"

import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"

import { publicVenuePath } from "@/components/settings/settings-model"
import {
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import type { VenueSettingsValues } from "@/lib/validations/venue-settings"

const INPUT_CLASS = "h-[38px] rounded-lg"

type ProfileCardProps = {
  form: UseFormReturn<VenueSettingsValues>
  slug: string
}

function ProfileCard({ form, slug }: ProfileCardProps): React.JSX.Element {
  const { errors } = form.formState
  const description = form.watch("description")

  return (
    <SectionCard aria-labelledby="pf-h" id="profile">
      <SectionHeader
        description="Shown at the top of your public page."
        id="pf-h"
        title="Venue profile"
      />
      <SectionBody className="flex flex-col gap-[18px]">
        <div className="grid gap-4 md:grid-cols-2">
          <FormField error={errors.name?.message} htmlFor="venue-name" label="Venue name">
            <Input
              aria-invalid={!!errors.name}
              className={INPUT_CLASS}
              id="venue-name"
              {...form.register("name")}
            />
          </FormField>
          <FormField
            hint="Your public link is set when the venue is created."
            htmlFor="venue-slug"
            label="Public link"
          >
            <div className="flex">
              <span className="flex items-center rounded-l-lg border border-r-0 border-border bg-surface-2 px-3 text-sm font-normal text-muted-foreground">
                {publicVenuePath("")}
              </span>
              <Input
                className="h-[38px] rounded-l-none rounded-r-lg"
                id="venue-slug"
                readOnly
                value={slug}
              />
            </div>
          </FormField>
        </div>
        <FormField
          error={errors.description?.message}
          hint={`${description.length} of 2,000 characters`}
          htmlFor="venue-description"
          label="About"
        >
          <Textarea
            aria-invalid={!!errors.description}
            className="rounded-lg leading-normal"
            id="venue-description"
            rows={4}
            {...form.register("description")}
          />
        </FormField>
        <div className="grid gap-4 md:grid-cols-2">
          <FormField error={errors.email?.message} htmlFor="venue-email" label="Contact email">
            <Input
              aria-invalid={!!errors.email}
              className={INPUT_CLASS}
              id="venue-email"
              type="email"
              {...form.register("email")}
            />
          </FormField>
          <FormField error={errors.phone?.message} htmlFor="venue-phone" label="Contact number">
            <Input
              aria-invalid={!!errors.phone}
              className={INPUT_CLASS}
              id="venue-phone"
              type="tel"
              {...form.register("phone")}
            />
          </FormField>
        </div>
        <FormField error={errors.website?.message} htmlFor="venue-website" label="Website">
          <Input
            aria-invalid={!!errors.website}
            className={INPUT_CLASS}
            id="venue-website"
            placeholder="https://"
            type="url"
            {...form.register("website")}
          />
        </FormField>
      </SectionBody>
    </SectionCard>
  )
}

export { INPUT_CLASS, ProfileCard }
