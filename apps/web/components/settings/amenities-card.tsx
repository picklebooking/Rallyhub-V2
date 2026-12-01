"use client"

import { useState } from "react"
import { useWatch, type UseFormReturn } from "react-hook-form"
import { Check, Plus } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { AMENITY_SUGGESTIONS } from "@/components/site/onboarding/onboard-steps"
import { INPUT_CLASS } from "@/components/settings/profile-card"
import {
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import type { VenueSettingsValues } from "@/lib/validations/venue-settings"

function AmenitiesCard({
  form,
  disabled,
}: {
  form: UseFormReturn<VenueSettingsValues>
  disabled: boolean
}): React.JSX.Element {
  const amenities = useWatch({ control: form.control, name: "amenities" })
  const [draft, setDraft] = useState("")
  const has = (name: string) =>
    amenities.some((item) => item.toLowerCase() === name.toLowerCase())
  const set = (next: string[]) =>
    form.setValue("amenities", next, {
      shouldDirty: true,
      shouldValidate: true,
    })
  const options = [
    ...AMENITY_SUGGESTIONS,
    ...amenities.filter(
      (item) =>
        !AMENITY_SUGGESTIONS.some(
          (suggestion) => suggestion.toLowerCase() === item.toLowerCase()
        )
    ),
  ]
  const full = amenities.length >= 20
  const duplicate = has(draft.trim())

  function add(): void {
    const name = draft.trim()
    if (disabled || !name || duplicate || full || name.length > 40) return
    set([...amenities, name])
    setDraft("")
  }

  return (
    <SectionCard aria-labelledby="amenities-heading" id="amenities">
      <SectionHeader
        id="amenities-heading"
        title="Amenities"
        description="Choose the facilities available at your venue. Select an amenity again to remove it."
      />
      <SectionBody className="flex flex-col gap-4">
        <div
          aria-labelledby="amenities-heading"
          className="flex flex-wrap gap-2"
          role="group"
        >
          {options.map((name) => {
            const selected = has(name)
            return (
              <Button
                aria-pressed={selected}
                className="h-auto min-h-9 max-w-full rounded-lg break-words whitespace-normal"
                disabled={disabled || (!selected && full)}
                key={name}
                onClick={() =>
                  set(
                    selected
                      ? amenities.filter(
                          (item) => item.toLowerCase() !== name.toLowerCase()
                        )
                      : [...amenities, name]
                  )
                }
                type="button"
                variant={selected ? "secondary" : "outline"}
              >
                {selected ? (
                  <Check aria-hidden="true" className="size-4 shrink-0" />
                ) : null}
                {name}
              </Button>
            )
          })}
        </div>
        <FormField htmlFor="custom-amenity" label="Add a custom amenity">
          <div className="flex gap-2">
            <Input
              aria-describedby="amenities-status"
              className={INPUT_CLASS}
              disabled={disabled || full}
              id="custom-amenity"
              maxLength={40}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing)
                  return
                event.preventDefault()
                add()
              }}
              placeholder="e.g. Shower rooms"
              value={draft}
            />
            <Button
              disabled={disabled || !draft.trim() || duplicate || full}
              onClick={add}
              type="button"
              variant="outline"
            >
              <Plus aria-hidden="true" className="size-4" /> Add
            </Button>
          </div>
        </FormField>
        <p
          aria-live="polite"
          className="text-xs text-muted-foreground"
          id="amenities-status"
        >
          {duplicate ? "This amenity is already selected. " : ""}
          {full
            ? "20 amenities selected. Remove one to add another."
            : `${amenities.length} of 20 selected. Up to 40 characters per amenity.`}
        </p>
        {form.formState.errors.amenities ? (
          <p className="text-xs text-bad" role="alert">
            {form.formState.errors.amenities.message ??
              "Each amenity must contain 1–40 characters."}
          </p>
        ) : null}
      </SectionBody>
    </SectionCard>
  )
}

export { AmenitiesCard }
