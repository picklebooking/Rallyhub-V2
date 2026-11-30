"use client"

import { Controller, useFormContext, useWatch } from "react-hook-form"

import { Switch } from "@workspace/ui/components/switch"

import { SelectField } from "@/components/venue-admin/rates/select-field"
import { hoursLabel } from "@/components/venue-admin/rates/rates-view"
import {
  TIME_OPTIONS,
  timeLabel,
} from "@/lib/venue-admin/booking-settings-form"
import type { RatesHoursValues } from "@/lib/validations/rates-hours"

const TIME_SELECT_OPTIONS = TIME_OPTIONS.map((time) => ({
  value: time,
  label: timeLabel(time),
}))

function DayRow({ index }: { index: number }): React.JSX.Element {
  const { control, formState } = useFormContext<RatesHoursValues>()
  const day = useWatch({ control, name: `days.${index}` })
  const error = formState.errors.days?.[index]?.closesAt?.message
  const errorId = `day-${day.key}-error`

  return (
    <div className="border-b border-border px-5 py-[13px] last:border-b-0">
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-[120px] font-semibold">{day.label}</div>
        <Controller
          control={control}
          name={`days.${index}.open`}
          render={({ field }) => (
            <Switch
              aria-label={`${day.label} open`}
              checked={field.value}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <span className="w-12 text-[12.5px] text-muted-foreground">
          {day.open ? "Open" : "Closed"}
        </span>
        <Controller
          control={control}
          name={`days.${index}.opensAt`}
          render={({ field }) => (
            <SelectField
              className={day.open ? "w-[130px]" : "w-[130px] opacity-50"}
              disabled={!day.open}
              label={`${day.label} opens`}
              onChange={field.onChange}
              options={TIME_SELECT_OPTIONS}
              value={field.value}
            />
          )}
        />
        <span className="text-muted-foreground">to</span>
        <Controller
          control={control}
          name={`days.${index}.closesAt`}
          render={({ field }) => (
            <SelectField
              className={day.open ? "w-[130px]" : "w-[130px] opacity-50"}
              disabled={!day.open}
              invalid={!!error}
              label={`${day.label} closes`}
              onChange={field.onChange}
              options={TIME_SELECT_OPTIONS}
              value={field.value}
            />
          )}
        />
        <span className="ml-auto text-[12.5px] text-muted-foreground">
          {day.open ? hoursLabel(day.opensAt, day.closesAt) : "Closed all day"}
        </span>
      </div>
      {error ? (
        <p className="mt-1.5 text-xs text-bad" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export { DayRow }
