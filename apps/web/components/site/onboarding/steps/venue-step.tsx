"use client"

import { useEffect, useState } from "react"
import { CheckIcon, PlusIcon } from "lucide-react"
import { Controller, useFormContext, useWatch } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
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
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { cn } from "@workspace/ui/lib/utils"

import { LocationFields } from "@/components/site/onboarding/steps/location-fields"
import { VenuePreviewRail } from "@/components/site/onboarding/listing-rail"
import {
  AMENITY_SUGGESTIONS,
  COURT_SETTING_OPTIONS,
  INPUT_CLASS,
  SELECT_TRIGGER_CLASS,
  TIMEZONES,
} from "@/components/site/onboarding/onboard-steps"
import {
  Rise,
  StepGrid,
  StepIntro,
} from "@/components/site/onboarding/step-parts"
import {
  MAX_AMENITIES,
  MAX_AMENITY_LENGTH,
  slugFromName,
  type OnboardValues,
} from "@/lib/validations/onboard"

function CourtSettingField() {
  const form = useFormContext<OnboardValues>()
  const error = form.formState.errors.venue?.courtSetting
  return (
    <Field data-invalid={!!error}>
      <FieldLabel id="onboard-setting-label">Indoor or outdoor?</FieldLabel>
      <Controller
        control={form.control}
        name="venue.courtSetting"
        render={({ field }) => (
          <RadioGroup
            aria-labelledby="onboard-setting-label"
            className="grid gap-2.5 sm:grid-cols-3"
            onValueChange={field.onChange}
            value={field.value ?? ""}
          >
            {COURT_SETTING_OPTIONS.map((option, index) => {
              const id = `onboard-setting-${option.value.toLowerCase()}`
              return (
                <label
                  className={cn(
                    "flex cursor-pointer flex-col gap-2 rounded-2xl border border-input bg-card p-3.5 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30",
                    field.value === option.value &&
                      "border-primary bg-primary/5"
                  )}
                  htmlFor={id}
                  key={option.value}
                >
                  <span className="flex items-center justify-between">
                    <span className="text-[15px] font-semibold">
                      {option.label}
                    </span>
                    <RadioGroupItem
                      aria-invalid={!!error}
                      id={id}
                      ref={index === 0 ? field.ref : undefined}
                      value={option.value}
                    />
                  </span>
                  <span className="text-[13px] leading-snug text-muted-foreground">
                    {option.description}
                  </span>
                </label>
              )
            })}
          </RadioGroup>
        )}
      />
      <FieldError errors={[error]} />
    </Field>
  )
}

function AmenitiesField() {
  const form = useFormContext<OnboardValues>()
  const amenities = useWatch({
    control: form.control,
    name: "venue.amenities",
  })
  const [draft, setDraft] = useState("")
  const error = form.formState.errors.venue?.amenities
  const has = (name: string) =>
    amenities.some((item) => item.toLowerCase() === name.toLowerCase())
  const set = (next: string[]) =>
    form.setValue("venue.amenities", next, { shouldDirty: true })
  const toggle = (name: string) =>
    set(
      has(name)
        ? amenities.filter((item) => item.toLowerCase() !== name.toLowerCase())
        : [...amenities, name]
    )
  // Anything the owner typed shows as a chip too, so it can be removed again.
  const options = [
    ...AMENITY_SUGGESTIONS,
    ...amenities.filter(
      (item) =>
        !AMENITY_SUGGESTIONS.some(
          (suggestion) => suggestion.toLowerCase() === item.toLowerCase()
        )
    ),
  ]

  function addDraft() {
    const name = draft.trim()
    if (!name || has(name) || amenities.length >= MAX_AMENITIES) return
    set([...amenities, name.slice(0, MAX_AMENITY_LENGTH)])
    setDraft("")
  }

  return (
    <Field data-invalid={!!error}>
      <FieldLabel id="onboard-amenities-label">
        Amenities{" "}
        <span className="font-normal text-muted-foreground">(optional)</span>
      </FieldLabel>
      <div
        aria-labelledby="onboard-amenities-label"
        className="flex flex-wrap gap-2"
        role="group"
      >
        {options.map((name) => {
          const on = has(name)
          return (
            <Button
              aria-pressed={on}
              className="h-9 rounded-full px-3.5 text-sm"
              key={name}
              onClick={() => toggle(name)}
              type="button"
              variant={on ? "secondary" : "outline"}
            >
              {on ? <CheckIcon data-icon="inline-start" /> : null}
              {name}
            </Button>
          )
        })}
      </div>
      <div className="flex gap-2">
        <Input
          aria-label="Add an amenity"
          className="h-11 rounded-2xl border-input bg-background px-4 text-base"
          maxLength={MAX_AMENITY_LENGTH}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return
            // Adds the chip instead of submitting the whole step.
            event.preventDefault()
            addDraft()
          }}
          placeholder="Add your own, e.g. Shower rooms"
          value={draft}
        />
        <Button
          className="h-11 rounded-2xl px-4"
          disabled={!draft.trim() || amenities.length >= MAX_AMENITIES}
          onClick={addDraft}
          type="button"
          variant="outline"
        >
          <PlusIcon data-icon="inline-start" />
          Add
        </Button>
      </div>
      <FieldError errors={[error]} />
    </Field>
  )
}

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
      <StepGrid rail={<VenuePreviewRail />}>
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
        <Rise>
          <LocationFields />
        </Rise>
        <Rise className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors?.phone}>
            <FieldLabel htmlFor="onboard-phone">
              Phone{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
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
        <Rise>
          <CourtSettingField />
        </Rise>
        <Rise>
          <AmenitiesField />
        </Rise>
      </StepGrid>
    </>
  )
}

export { VenueStep }
