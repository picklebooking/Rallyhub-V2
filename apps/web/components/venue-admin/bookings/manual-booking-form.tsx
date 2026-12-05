"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@workspace/ui/components/button"
import { DialogFooter } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"

import { FormField } from "@/components/venue-admin/ui"
import {
  DIALOG_BTN,
  DIALOG_BTN_OUTLINE,
  DIALOG_FIELD,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { useBookingSettings } from "@/hooks/venue-admin/use-booking-settings"
import { useManualBooking } from "@/hooks/venue-admin/use-manual-booking"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  EMPTY_MANUAL_BOOKING,
  manualBookingSchema,
  toManualBookingRequest,
  type ManualBookingValues,
} from "@/lib/validations/manual-booking"
import {
  durationOptions,
  startTimeOptions,
} from "@/lib/venue-admin/manual-booking-view"

type ManualBookingCourt = { courtId: string; name: string }

type ManualBookingDefaults = {
  courtId?: string
  date?: string
  startTime?: string
}

type ManualBookingFormProps = {
  venueId: string
  timezone: string
  courts: readonly ManualBookingCourt[]
  defaults?: ManualBookingDefaults
  onDone: () => void
}

const FIELD_CONTROL = cn(DIALOG_FIELD, "h-[38px] w-full text-[13px]")
const FIELD_GAP = "gap-3"

function ManualBookingForm({
  venueId,
  timezone,
  courts,
  defaults,
  onDone,
}: ManualBookingFormProps): React.JSX.Element {
  const create = useManualBooking(venueId)
  const settings = useBookingSettings(venueId)
  const [problem, setProblem] = useState<string | null>(null)
  const form = useForm<ManualBookingValues>({
    resolver: zodResolver(manualBookingSchema),
    defaultValues: {
      ...EMPTY_MANUAL_BOOKING,
      courtId: defaults?.courtId ?? courts[0]?.courtId ?? "",
      date: defaults?.date ?? "",
      startTime: defaults?.startTime ?? "",
    },
  })
  const { control, register, formState } = form
  const errors = formState.errors

  const durations = durationOptions(
    settings.data?.minDurationHours ?? 1,
    settings.data?.maxDurationHours ?? 8
  )
  const times = startTimeOptions(settings.data?.startAlignment ?? "HALF_HOUR")

  const onSubmit = form.handleSubmit(async (values) => {
    setProblem(null)
    try {
      const reservation = await create.mutateAsync(
        toManualBookingRequest(values, timezone)
      )
      toast.success(`Booking ${reservation.reference} added`)
      onDone()
    } catch (error: unknown) {
      setProblem(getApiErrorMessage(error, "Couldn’t add this booking."))
    }
  })

  return (
    <form className="flex flex-col gap-6" noValidate onSubmit={onSubmit}>
      <FormField
        className={FIELD_GAP}
        error={errors.courtId?.message}
        htmlFor="manual-court"
        label="Court"
      >
        <Controller
          control={control}
          name="courtId"
          render={({ field }) => (
            <Select onValueChange={field.onChange} value={field.value}>
              <SelectTrigger className={FIELD_CONTROL} id="manual-court">
                <SelectValue placeholder="Choose a court" />
              </SelectTrigger>
              <SelectContent className="site-theme font-workspace">
                {courts.map((court) => (
                  <SelectItem key={court.courtId} value={court.courtId}>
                    {court.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <div className="grid gap-6 sm:grid-cols-3 sm:gap-4">
        <FormField
          className={FIELD_GAP}
          error={errors.date?.message}
          htmlFor="manual-date"
          label="Date"
        >
          <Input
            className={FIELD_CONTROL}
            id="manual-date"
            type="date"
            {...register("date")}
          />
        </FormField>
        <FormField
          className={FIELD_GAP}
          error={errors.startTime?.message}
          htmlFor="manual-start"
          label="Start"
        >
          <Controller
            control={control}
            name="startTime"
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger className={FIELD_CONTROL} id="manual-start">
                  <SelectValue placeholder="Time" />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace max-h-64">
                  {times.map((time) => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField
          className={FIELD_GAP}
          error={errors.durationHours?.message}
          htmlFor="manual-duration"
          label="Duration"
        >
          <Controller
            control={control}
            name="durationHours"
            render={({ field }) => (
              <Select
                onValueChange={(value) => field.onChange(Number(value))}
                value={String(field.value)}
              >
                <SelectTrigger className={FIELD_CONTROL} id="manual-duration">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="site-theme font-workspace">
                  {durations.map((hours) => (
                    <SelectItem key={hours} value={String(hours)}>
                      {hours} {hours === 1 ? "hour" : "hours"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        <FormField
          className={FIELD_GAP}
          error={errors.guestName?.message}
          htmlFor="manual-guest-name"
          label="Guest name"
        >
          <Input
            autoComplete="off"
            className={FIELD_CONTROL}
            id="manual-guest-name"
            maxLength={100}
            {...register("guestName")}
          />
        </FormField>
        <FormField
          className={FIELD_GAP}
          error={errors.guestPhone?.message}
          hint="Optional."
          htmlFor="manual-guest-phone"
          label="Phone"
        >
          <Input
            autoComplete="off"
            className={FIELD_CONTROL}
            id="manual-guest-phone"
            inputMode="tel"
            maxLength={32}
            {...register("guestPhone")}
          />
        </FormField>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-2 px-4 py-3">
        <div>
          <label
            className="text-[13px] font-medium"
            htmlFor="manual-paid-at-counter"
          >
            Paid at the counter
          </label>
          <p className="text-xs text-muted-foreground">
            Leave off if the guest still owes this booking.
          </p>
        </div>
        <Controller
          control={control}
          name="paidAtCounter"
          render={({ field }) => (
            <Switch
              checked={field.value}
              id="manual-paid-at-counter"
              onCheckedChange={field.onChange}
            />
          )}
        />
      </div>

      {problem ? (
        <div
          className="rounded-lg border border-bad/30 bg-bad-soft px-4 py-3 text-[13px] font-medium text-bad"
          role="alert"
        >
          {problem}
        </div>
      ) : null}

      <DialogFooter className={DIALOG_FOOTER}>
        <Button
          className={DIALOG_BTN_OUTLINE}
          onClick={onDone}
          type="button"
          variant="outline"
        >
          Cancel
        </Button>
        <Button
          className={DIALOG_BTN}
          disabled={create.isPending}
          type="submit"
        >
          {create.isPending ? "Adding…" : "Add booking"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export { ManualBookingForm }
export type { ManualBookingCourt, ManualBookingDefaults }
