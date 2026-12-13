"use client"

import { Controller, useFormContext, useWatch } from "react-hook-form"

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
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
import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"

import { SELECT_TRIGGER_CLASS } from "@/components/site/onboarding/onboard-steps"
import { PricePreview } from "@/components/site/onboarding/price-preview"
import { Collapse, Rise, StepIntro } from "@/components/site/onboarding/step-parts"
import {
  eveningStartHours,
  hourLabel,
  type OnboardValues,
} from "@/lib/validations/onboard"

const MONEY_GROUP = "h-12 rounded-2xl border-input bg-background"

function MoneyInput({
  id,
  name,
  invalid,
  describedBy,
}: {
  id: string
  name: "rates.hourlyRate" | "rates.eveningRate"
  invalid: boolean
  describedBy?: string
}) {
  const form = useFormContext<OnboardValues>()
  return (
    <InputGroup className={MONEY_GROUP}>
      <InputGroupAddon className="pl-4 text-base font-semibold">₱</InputGroupAddon>
      <InputGroupInput
        aria-describedby={describedBy}
        aria-invalid={invalid}
        className="h-full text-base font-semibold tabular-nums"
        id={id}
        inputMode="decimal"
        placeholder="0.00"
        {...form.register(name)}
      />
    </InputGroup>
  )
}

function RatesStep() {
  const form = useFormContext<OnboardValues>()
  const errors = form.formState.errors.rates
  const [eveningEnabled, opensAt, closesAt] = useWatch({
    control: form.control,
    name: ["rates.eveningEnabled", "courts.opensAt", "courts.closesAt"],
  })
  const startHours = eveningStartHours(opensAt, closesAt)

  return (
    <>
      <StepIntro step="rates" />
      <div className="grid gap-5">
        <Rise>
          <Field data-invalid={!!errors?.hourlyRate}>
            <FieldLabel htmlFor="onboard-hourly-rate">
              Standard rate
              <span className="font-normal text-muted-foreground">
                per court, per hour
              </span>
            </FieldLabel>
            <MoneyInput
              id="onboard-hourly-rate"
              invalid={!!errors?.hourlyRate}
              name="rates.hourlyRate"
            />
            <FieldError errors={[errors?.hourlyRate]} />
          </Field>
        </Rise>
        <Rise>
          <div
            className={cn(
              "rounded-2xl border px-4 transition-colors duration-300",
              eveningEnabled ? "border-primary" : "border-input"
            )}
          >
            <Field className="py-3.5" orientation="horizontal">
              <FieldContent>
                <FieldLabel htmlFor="onboard-evening-toggle">
                  Charge an evening rate
                </FieldLabel>
                <FieldDescription>
                  A different price from a set time until closing.
                </FieldDescription>
              </FieldContent>
              <Controller
                control={form.control}
                name="rates.eveningEnabled"
                render={({ field }) => (
                  <Switch
                    aria-controls="onboard-evening-fields"
                    checked={field.value}
                    id="onboard-evening-toggle"
                    onCheckedChange={field.onChange}
                    ref={field.ref}
                  />
                )}
              />
            </Field>
            <Collapse
              className="grid gap-4 pb-4 sm:grid-cols-2"
              id="onboard-evening-fields"
              open={eveningEnabled}
            >
              <Field data-invalid={!!errors?.eveningRate}>
                <FieldLabel htmlFor="onboard-evening-rate">
                  Evening rate
                </FieldLabel>
                <MoneyInput
                  id="onboard-evening-rate"
                  invalid={!!errors?.eveningRate}
                  name="rates.eveningRate"
                />
                <FieldError errors={[errors?.eveningRate]} />
              </Field>
              <Field data-invalid={!!errors?.eveningStartsAtMinute}>
                <FieldLabel htmlFor="onboard-evening-start">
                  Evening rate starts at
                </FieldLabel>
                <Controller
                  control={form.control}
                  name="rates.eveningStartsAtMinute"
                  render={({ field }) => (
                    <Select
                      onValueChange={(value) => field.onChange(Number(value))}
                      value={
                        startHours.includes(field.value / 60)
                          ? String(field.value)
                          : ""
                      }
                    >
                      <SelectTrigger
                        aria-invalid={!!errors?.eveningStartsAtMinute}
                        className={SELECT_TRIGGER_CLASS}
                        id="onboard-evening-start"
                        ref={field.ref}
                      >
                        <SelectValue placeholder="Pick a time" />
                      </SelectTrigger>
                      <SelectContent>
                        {startHours.map((hour) => (
                          <SelectItem key={hour} value={String(hour * 60)}>
                            {hourLabel(hour)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors?.eveningStartsAtMinute]} />
              </Field>
            </Collapse>
          </div>
        </Rise>
        <Rise>
          <PricePreview />
        </Rise>
      </div>
    </>
  )
}

export { RatesStep }
