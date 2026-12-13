"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { useFormContext, useWatch } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { FieldError } from "@workspace/ui/components/field"

import {
  COURT_SETTING_OPTIONS,
  STEP_COPY,
  TIMEZONES,
  WEEKDAY_LABELS,
} from "@/components/site/onboarding/onboard-steps"
import { Rise, StepIntro } from "@/components/site/onboarding/step-parts"
import { formatPesoCents, rateToCents } from "@/lib/onboarding/pricing"
import {
  hourLabel,
  STEP_KEYS,
  WEEKDAYS,
  type OnboardSectionKey,
  type OnboardValues,
} from "@/lib/validations/onboard"

function money(value: string): string {
  const cents = rateToCents(value)
  return cents === null ? value : `${formatPesoCents(cents)} / hr`
}

const NOT_SET = "Not set"
const NOT_ADDED = "Not added yet"

function daysLabel(days: readonly string[]): string {
  if (days.length === WEEKDAYS.length) return "Every day"
  return WEEKDAYS.filter((day) => days.includes(day))
    .map((day) => WEEKDAY_LABELS[day].short)
    .join(", ")
}

function Group({
  section,
  onEdit,
  children,
}: {
  section: Exclude<OnboardSectionKey, "review">
  onEdit: (index: number) => void
  children: ReactNode
}) {
  const label = STEP_COPY[section].label
  return (
    <Rise>
      <section
        aria-labelledby={`onboard-review-${section}`}
        className="grid gap-2 rounded-[18px] border border-input px-[18px] py-4"
      >
        <header className="flex items-center justify-between">
          <h2
            className="text-[12.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase"
            id={`onboard-review-${section}`}
          >
            {label}
          </h2>
          <Button
            aria-label={`Edit ${label.toLowerCase()}`}
            className="-my-1 -mr-2 h-8 px-2 font-semibold text-primary"
            onClick={() => onEdit(STEP_KEYS.indexOf(section))}
            type="button"
            variant="ghost"
          >
            Edit
          </Button>
        </header>
        <dl className="grid gap-2">{children}</dl>
      </section>
    </Rise>
  )
}

function Item({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="shrink-0 text-muted-foreground">{term}</dt>
      <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  )
}

function ReviewStep({ onEdit }: { onEdit: (index: number) => void }) {
  const form = useFormContext<OnboardValues>()
  const [venue, details, courts, rates, payment] = useWatch({
    control: form.control,
    name: ["venue", "details", "courts", "rates", "payment"],
  })
  const terms = useWatch({
    control: form.control,
    name: "review.termsAccepted",
  })
  const termsError = form.formState.errors.review?.termsAccepted
  const setting = COURT_SETTING_OPTIONS.find(
    (option) => option.value === venue.courtSetting
  )
  const social = [details.facebookUrl, details.instagramUrl].filter(Boolean)
  const timezone =
    TIMEZONES.find((zone) => zone.value === venue.timezone)?.label ??
    venue.timezone

  return (
    <>
      <StepIntro step="review" />
      <div className="grid gap-3">
        <Group onEdit={onEdit} section="venue">
          <Item term="Venue">{venue.venueName}</Item>
          <Item term="Business">{venue.businessName}</Item>
          <Item term="Booking link">/venues/{venue.slug}</Item>
          <Item term="City">{venue.city || "Not set"}</Item>
          <Item term="Phone">{venue.phone || "Not set"}</Item>
          <Item term="Timezone">{timezone}</Item>
          <Item term="Courts are">{setting?.label ?? NOT_SET}</Item>
          <Item term="Amenities">
            {venue.amenities.length ? venue.amenities.join(", ") : NOT_SET}
          </Item>
        </Group>
        <Group onEdit={onEdit} section="details">
          <Item term="Logo">
            {details.logoFile ? details.logoFile.name : NOT_ADDED}
          </Item>
          <Item term="Cover photo">
            {details.coverFile ? details.coverFile.name : NOT_ADDED}
          </Item>
          <Item term="Description">
            {details.description ? "Added" : NOT_ADDED}
          </Item>
          <Item term="Address">{details.address || NOT_SET}</Item>
          <Item term="Map pin">
            {details.latitude !== null && details.longitude !== null
              ? "Set"
              : NOT_SET}
          </Item>
          <Item term="Social">
            {social.length ? social.join(", ") : NOT_SET}
          </Item>
        </Group>
        <Group onEdit={onEdit} section="courts">
          <Item term="Courts">{courts.courtCount}</Item>
          <Item term="Open">
            {hourLabel(courts.opensAt)} to {hourLabel(courts.closesAt)}
          </Item>
          <Item term="Days">{daysLabel(courts.operatingDays)}</Item>
        </Group>
        <Group onEdit={onEdit} section="rates">
          <Item term="Standard">{money(rates.hourlyRate)}</Item>
          <Item term="Evening">
            {rates.eveningEnabled
              ? `${money(rates.eveningRate)} from ${hourLabel(rates.eveningStartsAtMinute / 60)}`
              : "No evening rate"}
          </Item>
        </Group>
        <Group onEdit={onEdit} section="payment">
          <Item term="Method">
            {payment.mode === "PAYMONGO" ? "PayMongo" : "Manual QR"}
          </Item>
          {payment.mode === "MANUAL_QR" ? (
            <Item term="Payment QR">
              {payment.qrFile ? payment.qrFile.name : "Not added yet"}
            </Item>
          ) : null}
        </Group>
        <Rise>
          <section
            aria-labelledby="onboard-review-agreement"
            className="grid gap-2 rounded-[18px] border border-input px-[18px] py-4"
          >
            <h2
              className="text-[12.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase"
              id="onboard-review-agreement"
            >
              Agreement
            </h2>
            <label
              className="flex cursor-pointer items-start gap-3 text-sm leading-snug"
              htmlFor="onboard-terms"
            >
              <Checkbox
                aria-invalid={!!termsError}
                checked={terms}
                className="mt-0.5"
                id="onboard-terms"
                onCheckedChange={(value) =>
                  form.setValue("review.termsAccepted", value === true, {
                    shouldDirty: true,
                    shouldValidate: !!termsError,
                  })
                }
              />
              <span>
                I agree to the RallyHub{" "}
                <Link className="underline" href="/terms" target="_blank">
                  Terms
                </Link>{" "}
                and{" "}
                <Link className="underline" href="/privacy" target="_blank">
                  Privacy Policy
                </Link>
                , and that RallyHub may contact me about my venue.
              </span>
            </label>
            <FieldError errors={[termsError]} />
          </section>
        </Rise>
        {payment.mode === "MANUAL_QR" && !payment.qrFile ? (
          <Rise>
            <p className="px-1 text-sm text-muted-foreground">
              Players can book once your payment QR is uploaded. You can add it
              from payment settings after setup.
            </p>
          </Rise>
        ) : null}
      </div>
    </>
  )
}

export { ReviewStep }
