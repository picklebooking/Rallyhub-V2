"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { MinusIcon, PlusIcon } from "lucide-react"
import { Controller, useFormContext, useWatch } from "react-hook-form"

import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { CourtTiles } from "@/components/site/onboarding/court-tiles"
import { EASE_OUT } from "@/components/site/onboarding/onboard-motion"
import {
  SELECT_TRIGGER_CLASS,
  WEEKDAY_LABELS,
} from "@/components/site/onboarding/onboard-steps"
import { Rise, StepIntro } from "@/components/site/onboarding/step-parts"
import {
  hourLabel,
  MAX_COURTS,
  MIN_COURTS,
  WEEKDAYS,
  type OnboardValues,
} from "@/lib/validations/onboard"

const OPEN_HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const CLOSE_HOURS = Array.from({ length: 24 }, (_, hour) => hour + 1)

const COUNTER_BUTTON =
  "size-12 rounded-full border-input text-foreground hover:border-primary hover:text-primary [&_svg:not([class*='size-'])]:size-5"

function CourtCounter() {
  const reduce = useReducedMotion() ?? false
  const form = useFormContext<OnboardValues>()
  const count = useWatch({ control: form.control, name: "courts.courtCount" })
  const set = (next: number) =>
    form.setValue(
      "courts.courtCount",
      Math.min(MAX_COURTS, Math.max(MIN_COURTS, next)),
      { shouldDirty: true }
    )

  return (
    <div className="flex items-center gap-4">
      <Button
        aria-label="Remove a court"
        className={COUNTER_BUTTON}
        disabled={count <= MIN_COURTS}
        onClick={() => set(count - 1)}
        size="icon"
        type="button"
        variant="outline"
      >
        <MinusIcon />
      </Button>
      <output
        aria-live="polite"
        className="relative grid min-w-[2ch] place-items-center overflow-hidden font-heading text-[52px] leading-none font-extrabold tabular-nums"
        id="onboard-court-count"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -14 }}
            key={count}
            transition={{ duration: reduce ? 0.1 : 0.4, ease: EASE_OUT }}
          >
            {count}
          </motion.span>
        </AnimatePresence>
        <span className="sr-only">{count === 1 ? " court" : " courts"}</span>
      </output>
      <Button
        aria-label="Add a court"
        className={COUNTER_BUTTON}
        disabled={count >= MAX_COURTS}
        onClick={() => set(count + 1)}
        size="icon"
        type="button"
        variant="outline"
      >
        <PlusIcon />
      </Button>
      <span aria-hidden="true" className="font-medium text-muted-foreground">
        {count === 1 ? "court" : "courts"}
      </span>
    </div>
  )
}

function HourSelect({
  name,
  id,
  hours,
  invalid,
}: {
  name: "courts.opensAt" | "courts.closesAt"
  id: string
  hours: number[]
  invalid: boolean
}) {
  const form = useFormContext<OnboardValues>()
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <Select
          onValueChange={(value) => field.onChange(Number(value))}
          value={String(field.value)}
        >
          <SelectTrigger
            aria-invalid={invalid}
            className={SELECT_TRIGGER_CLASS}
            id={id}
            ref={field.ref}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {hours.map((hour) => (
              <SelectItem key={hour} value={String(hour)}>
                {hourLabel(hour)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  )
}

function OperatingDays() {
  const form = useFormContext<OnboardValues>()
  const days = useWatch({
    control: form.control,
    name: "courts.operatingDays",
  })
  const error = form.formState.errors.courts?.operatingDays
  const toggle = (day: (typeof WEEKDAYS)[number]) =>
    form.setValue(
      "courts.operatingDays",
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day],
      { shouldDirty: true }
    )
  return (
    <Field data-invalid={!!error}>
      <FieldLabel id="onboard-days-label">Days you are open</FieldLabel>
      <div
        aria-labelledby="onboard-days-label"
        className="flex flex-wrap gap-2"
        role="group"
      >
        {WEEKDAYS.map((day) => {
          const on = days.includes(day)
          return (
            <Button
              aria-label={WEEKDAY_LABELS[day].long}
              aria-pressed={on}
              className="h-10 min-w-14 rounded-full px-3.5"
              key={day}
              onClick={() => toggle(day)}
              type="button"
              variant={on ? "default" : "outline"}
            >
              {WEEKDAY_LABELS[day].short}
            </Button>
          )
        })}
      </div>
      <FieldDescription>
        Days you leave off are closed, and players can&apos;t book them.
      </FieldDescription>
      <FieldError errors={[error]} />
    </Field>
  )
}

function CourtsStep() {
  const form = useFormContext<OnboardValues>()
  const errors = form.formState.errors.courts
  const count = useWatch({ control: form.control, name: "courts.courtCount" })

  return (
    <>
      <StepIntro step="courts" />
      <div className="grid gap-5">
        <Rise>
          <CourtCounter />
          <FieldError className="mt-2" errors={[errors?.courtCount]} />
        </Rise>
        <Rise>
          <CourtTiles count={count} />
        </Rise>
        <Rise>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="onboard-opens">Opens</FieldLabel>
              <HourSelect
                hours={OPEN_HOURS}
                id="onboard-opens"
                invalid={false}
                name="courts.opensAt"
              />
            </Field>
            <Field data-invalid={!!errors?.closesAt}>
              <FieldLabel htmlFor="onboard-closes">Closes</FieldLabel>
              <HourSelect
                hours={CLOSE_HOURS}
                id="onboard-closes"
                invalid={!!errors?.closesAt}
                name="courts.closesAt"
              />
              <FieldError errors={[errors?.closesAt]} />
            </Field>
          </div>
          <FieldDescription className="mt-2">
            The same hours apply to every day you are open. You can change them
            later.
          </FieldDescription>
        </Rise>
        <Rise>
          <OperatingDays />
        </Rise>
      </div>
    </>
  )
}

export { CourtsStep }
