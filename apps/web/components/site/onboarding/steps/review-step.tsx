"use client"

import type { ReactNode } from "react"
import { useFormContext, useWatch } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"

import { STEP_COPY, TIMEZONES } from "@/components/site/onboarding/onboard-steps"
import { Rise, StepIntro } from "@/components/site/onboarding/step-parts"
import { formatPesoCents, rateToCents } from "@/lib/onboarding/pricing"
import {
  hourLabel,
  STEP_KEYS,
  type OnboardSectionKey,
  type OnboardValues,
} from "@/lib/validations/onboard"

function money(value: string): string {
  const cents = rateToCents(value)
  return cents === null ? value : `${formatPesoCents(cents)} / hr`
}

function Group({
  section,
  onEdit,
  children,
}: {
  section: OnboardSectionKey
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
            className="text-[12.5px] font-bold tracking-[0.08em] text-muted-foreground uppercase"
            id={`onboard-review-${section}`}
          >
            {label}
          </h2>
          <Button
            aria-label={`Edit ${label.toLowerCase()}`}
            className="-my-1 -mr-2 h-8 px-2 font-bold text-primary"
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
      <dd className="min-w-0 text-right font-semibold [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  )
}

function ReviewStep({ onEdit }: { onEdit: (index: number) => void }) {
  const form = useFormContext<OnboardValues>()
  const [venue, courts, rates, payment] = useWatch({
    control: form.control,
    name: ["venue", "courts", "rates", "payment"],
  })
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
        </Group>
        <Group onEdit={onEdit} section="courts">
          <Item term="Courts">{courts.courtCount}</Item>
          <Item term="Open">
            {hourLabel(courts.opensAt)} to {hourLabel(courts.closesAt)}
          </Item>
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
