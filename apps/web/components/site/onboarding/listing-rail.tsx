"use client"

import {
  CheckCircle2Icon,
  CircleIcon,
  InfoIcon,
  LinkIcon,
  MapPinIcon,
} from "lucide-react"
import { useFormContext, useWatch } from "react-hook-form"

import { Badge } from "@workspace/ui/components/badge"
import { cn } from "@workspace/ui/lib/utils"

import { COURT_SETTING_OPTIONS } from "@/components/site/onboarding/onboard-steps"
import type { OnboardValues } from "@/lib/validations/onboard"

function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
  return letters.join("") || "RH"
}

function Tip({ children }: { children: string }) {
  return (
    <p className="flex gap-2.5 rounded-2xl bg-secondary px-3.5 py-3 text-[13px] leading-snug text-secondary-foreground">
      <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

/** "Players will see" card that follows the Venue step as it is filled in. */
function VenuePreviewRail() {
  const form = useFormContext<OnboardValues>()
  const venue = useWatch({ control: form.control, name: "venue" })
  const setting = COURT_SETTING_OPTIONS.find(
    (option) => option.value === venue.courtSetting
  )
  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5 text-[12.5px] font-semibold text-muted-foreground">
          Players will see
          <Badge variant="secondary">Preview</Badge>
        </div>
        <div className="grid gap-2.5 p-3.5">
          <div className="grid h-24 place-items-center rounded-xl bg-primary/10 font-heading text-2xl font-semibold text-primary">
            {initials(venue.venueName)}
          </div>
          <h3 className="font-heading text-base font-semibold break-words">
            {venue.venueName || "Your venue name"}
          </h3>
          <ul className="grid gap-1 text-[13px] text-muted-foreground">
            {venue.city ? (
              <li className="flex items-center gap-2">
                <MapPinIcon aria-hidden className="size-3.5" />
                {venue.city}
              </li>
            ) : null}
            {setting ? (
              <li className="flex items-center gap-2">
                <CheckCircle2Icon aria-hidden className="size-3.5" />
                {setting.label} courts
              </li>
            ) : null}
            <li className="flex items-center gap-2 break-all">
              <LinkIcon aria-hidden className="size-3.5 shrink-0" />
              /venues/
              {venue.slug || "your-link"}
            </li>
          </ul>
          {venue.amenities.length ? (
            <div className="flex flex-wrap gap-1.5">
              {venue.amenities.slice(0, 6).map((amenity) => (
                <Badge key={amenity} variant="secondary">
                  {amenity}
                </Badge>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <Tip>
        Photos, location and contact come next. All of it can be edited later
        from Venue settings.
      </Tip>
    </>
  )
}

/** Checklist that nudges owners toward a complete listing. Purely informational. */
function ListingStrengthRail() {
  const form = useFormContext<OnboardValues>()
  const details = useWatch({ control: form.control, name: "details" })
  const checks = [
    { label: "Venue name and link", done: true },
    { label: "Logo", done: details.logoFile !== null },
    { label: "Description", done: details.description.trim() !== "" },
    { label: "Cover photo", done: details.coverFile !== null },
    {
      label: "Exact location pin",
      done: details.latitude !== null && details.longitude !== null,
    },
  ]
  const score = checks.filter((check) => check.done).length
  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5 text-[12.5px] font-semibold text-muted-foreground">
          Listing strength
          <Badge variant="secondary">Optional</Badge>
        </div>
        <div className="grid gap-2.5 p-3.5">
          <div
            aria-label={`${score} of ${checks.length} done`}
            aria-valuemax={checks.length}
            aria-valuemin={0}
            aria-valuenow={score}
            className="h-1.5 overflow-hidden rounded-full bg-input"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${(score / checks.length) * 100}%` }}
            />
          </div>
          <ul className="grid gap-2 text-[13px]">
            {checks.map((check) => (
              <li
                className={cn(
                  "flex items-center gap-2",
                  check.done ? "text-foreground" : "text-muted-foreground"
                )}
                key={check.label}
              >
                {check.done ? (
                  <CheckCircle2Icon
                    aria-hidden
                    className="size-4 text-primary"
                  />
                ) : (
                  <CircleIcon aria-hidden className="size-4" />
                )}
                {check.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Tip>
        Listings with photos and a pinned location get found and booked more.
        You can skip this step and come back anytime.
      </Tip>
    </>
  )
}

export { ListingStrengthRail, VenuePreviewRail }
