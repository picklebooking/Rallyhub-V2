"use client"

import { useEffect } from "react"
import { Controller, useFormContext, useWatch } from "react-hook-form"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import {
  INPUT_CLASS,
  SELECT_TRIGGER_CLASS,
  TIMEZONES,
} from "@/components/site/onboarding/onboard-steps"
import { Rise, StepIntro } from "@/components/site/onboarding/step-parts"
import { slugFromName, type OnboardValues } from "@/lib/validations/onboard"

function VenueStep() {
  const form = useFormContext<OnboardValues>()
  const errors = form.formState.errors.venue
  const venueName = useWatch({ control: form.control, name: "venue.venueName" })
  const slugEdited = !!form.formState.dirtyFields.venue?.slug

  // Suggest a booking URL from the venue name until the owner types their own.
  useEffect(() => {
    if (!slugEdited) form.setValue("venue.slug", slugFromName(venueName))
  }, [venueName, slugEdited, form])

  return (
    <>
      <StepIntro step="venue" />
      <div className="grid gap-5">
        <Rise className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors?.businessName}>
            <FieldLabel htmlFor="onboard-business">Business name</FieldLabel>
            <Input
              aria-invalid={!!errors?.businessName}
              autoComplete="organization"
              className={INPUT_CLASS}
              id="onboard-business"
              {...form.register("venue.businessName")}
            />
            <FieldError errors={[errors?.businessName]} />
          </Field>
          <Field data-invalid={!!errors?.venueName}>
            <FieldLabel htmlFor="onboard-venue">Venue name</FieldLabel>
            <Input
              aria-invalid={!!errors?.venueName}
              className={INPUT_CLASS}
              id="onboard-venue"
              {...form.register("venue.venueName")}
            />
            <FieldError errors={[errors?.venueName]} />
          </Field>
        </Rise>
        <Rise>
          <Field data-invalid={!!errors?.slug}>
            <FieldLabel htmlFor="onboard-slug">Booking link</FieldLabel>
            <InputGroup className="h-12 rounded-2xl border-input bg-background">
              <InputGroupAddon className="pr-0 pl-4 text-base font-normal">
                /venues/
              </InputGroupAddon>
              <InputGroupInput
                aria-describedby="onboard-slug-hint"
                aria-invalid={!!errors?.slug}
                autoCapitalize="none"
                autoCorrect="off"
                className="h-full pl-0.5 text-base"
                id="onboard-slug"
                spellCheck={false}
                {...form.register("venue.slug")}
              />
            </InputGroup>
            <FieldDescription id="onboard-slug-hint">
              Lowercase letters, numbers and hyphens. We suggest one from your
              venue name.
            </FieldDescription>
            <FieldError errors={[errors?.slug]} />
          </Field>
        </Rise>
        <Rise className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors?.city}>
            <FieldLabel htmlFor="onboard-city">
              City <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              aria-invalid={!!errors?.city}
              autoComplete="address-level2"
              className={INPUT_CLASS}
              id="onboard-city"
              {...form.register("venue.city")}
            />
            <FieldError errors={[errors?.city]} />
          </Field>
          <Field data-invalid={!!errors?.phone}>
            <FieldLabel htmlFor="onboard-phone">
              Phone <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              aria-invalid={!!errors?.phone}
              autoComplete="tel"
              className={INPUT_CLASS}
              id="onboard-phone"
              inputMode="tel"
              {...form.register("venue.phone")}
            />
            <FieldError errors={[errors?.phone]} />
          </Field>
        </Rise>
        <Rise>
          <Field>
            <FieldLabel htmlFor="onboard-timezone">Timezone</FieldLabel>
            <Controller
              control={form.control}
              name="venue.timezone"
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger
                    className={SELECT_TRIGGER_CLASS}
                    id="onboard-timezone"
                    ref={field.ref}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((zone) => (
                      <SelectItem key={zone.value} value={zone.value}>
                        {zone.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            <FieldDescription>
              Bookings are checked against your opening hours in this timezone.
            </FieldDescription>
          </Field>
        </Rise>
      </div>
    </>
  )
}

export { VenueStep }
