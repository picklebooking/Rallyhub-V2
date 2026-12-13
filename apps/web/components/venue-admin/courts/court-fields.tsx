"use client"

import { Controller, useWatch, type UseFormReturn } from "react-hook-form"

import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"

import { FormField } from "@/components/venue-admin/ui"
import { COURT_NAME_MAX, type CourtFormValues } from "@/lib/validations/court"

const INPUT = "h-[38px] rounded-lg"
const UNSET = "unset"

/** Name, setting and premium pricing, shared by the add form and edit dialog. */
function CourtFields({
  form,
  idPrefix,
}: {
  form: UseFormReturn<CourtFormValues>
  idPrefix: string
}): React.JSX.Element {
  const {
    register,
    control,
    formState: { errors },
  } = form
  const isPremium = useWatch({ control, name: "isPremium" })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start gap-4">
        <FormField
          className="min-w-[200px] flex-1"
          error={errors.name?.message}
          htmlFor={`${idPrefix}-name`}
          label="Court name"
        >
          <Input
            className={INPUT}
            id={`${idPrefix}-name`}
            maxLength={COURT_NAME_MAX}
            placeholder="Court 5"
            {...register("name")}
          />
        </FormField>
        <FormField
          className="w-[180px]"
          htmlFor={`${idPrefix}-placement`}
          label="Setting"
        >
          <Controller
            control={control}
            name="placement"
            render={({ field }) => (
              <Select
                onValueChange={(value) =>
                  field.onChange(value === UNSET ? "" : value)
                }
                value={field.value || UNSET}
              >
                <SelectTrigger
                  className={`${INPUT} w-full`}
                  id={`${idPrefix}-placement`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace">
                  <SelectItem value={UNSET}>Not set</SelectItem>
                  <SelectItem value="INDOOR">Indoor</SelectItem>
                  <SelectItem value="OUTDOOR">Outdoor</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>
      <div className="flex items-center gap-2.5 text-[13px]">
        <Controller
          control={control}
          name="isPremium"
          render={({ field }) => (
            <Switch
              checked={field.value}
              id={`${idPrefix}-premium`}
              onCheckedChange={field.onChange}
            />
          )}
        />
        <label htmlFor={`${idPrefix}-premium`}>Premium court</label>
      </div>
      {isPremium ? (
        <div className="flex flex-wrap items-start gap-4">
          <FormField
            className="w-[180px]"
            error={errors.hourlyRate?.message}
            htmlFor={`${idPrefix}-rate`}
            label="Hourly rate (₱)"
          >
            <Input
              className={INPUT}
              id={`${idPrefix}-rate`}
              inputMode="decimal"
              placeholder="Venue rate"
              {...register("hourlyRate")}
            />
          </FormField>
          <FormField
            className="w-[180px]"
            error={errors.eveningRate?.message}
            htmlFor={`${idPrefix}-evening`}
            label="Evening rate (₱)"
          >
            <Input
              className={INPUT}
              id={`${idPrefix}-evening`}
              inputMode="decimal"
              placeholder="Same all day"
              {...register("eveningRate")}
            />
          </FormField>
          <p className="basis-full text-xs text-muted-foreground">
            Leave the rate empty to charge your venue rate. Evening hours start
            when your venue&apos;s do.
          </p>
        </div>
      ) : null}
    </div>
  )
}

export { CourtFields }
