"use client"

import { Controller, useFormContext } from "react-hook-form"

import { Switch } from "@workspace/ui/components/switch"

import {
  SelectField,
  type SelectOption,
} from "@/components/venue-admin/rates/select-field"
import { ResetDialog } from "@/components/venue-admin/rates/reset-dialog"
import {
  ComingSoonBadge,
  FormField,
  SectionBody,
  SectionCard,
  SectionHeader,
} from "@/components/venue-admin/ui"
import type { RatesHoursValues } from "@/lib/validations/rates-hours"

const hoursOption = (n: number): SelectOption => ({
  value: String(n),
  label: `${n} ${n === 1 ? "hour" : "hours"}`,
})
const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => hoursOption(i + 1))
const AHEAD_DAYS = [7, 14, 30, 60, 90, 180, 365]

const SLOT_OPTIONS: SelectOption[] = [
  { value: "60", label: "60 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "90", label: "90 minutes", comingSoon: true },
]

function aheadOptions(current: string): SelectOption[] {
  const days = new Set(AHEAD_DAYS)
  if (/^\d+$/.test(current)) days.add(Number(current))
  return [...days]
    .sort((a, b) => a - b)
    .map((n) => ({
      value: String(n),
      label: `${n} ${n === 1 ? "day" : "days"} ahead`,
    }))
}

type StaticFieldProps = {
  label: string
  hint: string
  value: string
  id: string
}

/** A designed field with no backend yet: static, disabled, badged. */
function StaticField({
  label,
  hint,
  value,
  id,
}: StaticFieldProps): React.JSX.Element {
  return (
    <FormField
      addon={<ComingSoonBadge />}
      hint={hint}
      htmlFor={id}
      label={label}
    >
      <SelectField
        disabled
        id={id}
        label={label}
        options={[{ value, label: value }]}
        value={value}
      />
    </FormField>
  )
}

type RulesCardProps = {
  isDefault: boolean
  onReset: () => Promise<boolean>
  isResetting: boolean
}

function RulesCard({
  isDefault,
  onReset,
  isResetting,
}: RulesCardProps): React.JSX.Element {
  const { control, formState, watch } = useFormContext<RatesHoursValues>()
  const { errors } = formState
  const horizon = watch("horizonDays")

  return (
    <SectionCard aria-labelledby="br-h">
      <SectionHeader
        actions={
          isDefault ? null : (
            <ResetDialog isPending={isResetting} onConfirm={onReset} />
          )
        }
        description={
          isDefault
            ? "Guardrails applied to every reservation. These are the default settings; saving makes them yours."
            : "Guardrails applied to every reservation."
        }
        id="br-h"
        title="Booking rules"
      />
      <SectionBody className="flex flex-col gap-[18px]">
        <div className="grid grid-cols-1 gap-4 min-[901px]:grid-cols-2">
          <FormField
            hint="The smallest block a player can book."
            htmlFor="rule-slot"
            label="Slot length"
          >
            <Controller
              control={control}
              name="startAlignment"
              render={({ field }) => (
                <SelectField
                  id="rule-slot"
                  label="Slot length"
                  onChange={(v) =>
                    field.onChange(v === "30" ? "HALF_HOUR" : "HOUR")
                  }
                  options={SLOT_OPTIONS}
                  value={field.value === "HALF_HOUR" ? "30" : "60"}
                />
              )}
            />
          </FormField>
          <FormField
            error={errors.minDurationHours?.message}
            hint="At least this long, per booking."
            htmlFor="rule-min"
            label="Shortest booking"
          >
            <Controller
              control={control}
              name="minDurationHours"
              render={({ field }) => (
                <SelectField
                  id="rule-min"
                  invalid={!!errors.minDurationHours}
                  label="Shortest booking"
                  onChange={field.onChange}
                  options={HOUR_OPTIONS}
                  value={field.value}
                />
              )}
            />
          </FormField>
          <FormField
            error={errors.maxDurationHours?.message}
            hint="Per booking."
            htmlFor="rule-max"
            label="Longest booking"
          >
            <Controller
              control={control}
              name="maxDurationHours"
              render={({ field }) => (
                <SelectField
                  id="rule-max"
                  invalid={!!errors.maxDurationHours}
                  label="Longest booking"
                  onChange={field.onChange}
                  options={HOUR_OPTIONS}
                  value={field.value}
                />
              )}
            />
          </FormField>
          <FormField
            error={errors.horizonDays?.message}
            hint="How far in advance slots open."
            htmlFor="rule-horizon"
            label="Book up to"
          >
            <Controller
              control={control}
              name="horizonDays"
              render={({ field }) => (
                <SelectField
                  id="rule-horizon"
                  invalid={!!errors.horizonDays}
                  label="Book up to"
                  onChange={field.onChange}
                  options={aheadOptions(horizon)}
                  value={field.value}
                />
              )}
            />
          </FormField>
          <StaticField
            hint="Closes a slot this long before it starts."
            id="rule-notice"
            label="Minimum notice"
            value="2 hours"
          />
          <StaticField
            hint="After this, the booking is not refunded."
            id="rule-cancel"
            label="Free cancellation until"
            value="24 hours before"
          />
          <StaticField
            hint="Released if no payment proof arrives."
            id="rule-hold"
            label="Hold unpaid slots for"
            value="2 hours"
          />
        </div>
        <div className="flex items-center gap-3.5 border-t border-border pt-3.5">
          <Switch
            aria-label="Auto-confirm"
            checked
            disabled
            onCheckedChange={() => undefined}
          />
          <div>
            <div className="flex items-center gap-2">
              <b className="font-semibold">
                Confirm automatically once payment is verified
              </b>
              <ComingSoonBadge />
            </div>
            <div className="text-[12.5px] text-muted-foreground">
              Turn off to approve every booking by hand.
            </div>
          </div>
        </div>
      </SectionBody>
    </SectionCard>
  )
}

export { RulesCard }
