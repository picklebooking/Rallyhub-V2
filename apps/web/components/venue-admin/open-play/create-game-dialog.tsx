"use client"

import { useEffect, useState } from "react"
import { useIsMutating } from "@tanstack/react-query"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm, useWatch } from "react-hook-form"
import type { BookingStartAlignment, WeeklyHours } from "@workspace/shared"

import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Switch } from "@workspace/ui/components/switch"
import { cn } from "@workspace/ui/lib/utils"

import { FormField } from "@/components/venue-admin/ui"
import {
  DIALOG_BTN,
  DIALOG_BTN_OUTLINE,
  DIALOG_CONTENT,
  DIALOG_FIELD,
  DIALOG_FOOTER,
} from "@/components/venue-admin/ui/dialog-styles"
import { useBookingSettings } from "@/hooks/venue-admin/use-booking-settings"
import { useNow } from "@/hooks/venue-admin/use-now"
import {
  createGameKey,
  useCreateHostedGame,
} from "@/hooks/venue-admin/use-venue-open-play"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  hostedGameSchema,
  MAX_SEATS,
  MIN_SEATS,
  toHostedGameRequest,
  type HostedGameValues,
} from "@/lib/validations/hosted-game"
import { isRealLocalTime } from "@/lib/validations/manual-booking"
import { localDate } from "@/lib/venue-admin/dashboard-view"
import {
  availableStartTimes,
  durationOptions,
} from "@/lib/venue-admin/manual-booking-view"

type Court = { courtId: string; name: string }

type FormProps = {
  venueId: string
  timezone: string
  courts: readonly Court[]
  onDone: () => void
}

const CONTROL = cn(DIALOG_FIELD, "h-[38px] w-full text-[13px]")

function GameFields({
  venueId,
  timezone,
  courts,
  onDone,
  alignment,
  weeklyHours,
  minDuration,
  maxDuration,
}: FormProps & {
  alignment: BookingStartAlignment
  weeklyHours: WeeklyHours
  minDuration: number
  maxDuration: number
}): React.JSX.Element {
  const create = useCreateHostedGame(venueId)
  const now = useNow() ?? new Date()
  const today = localDate(now, timezone)
  const [problem, setProblem] = useState<string | null>(null)
  const durations = durationOptions(minDuration, maxDuration)
  const form = useForm<HostedGameValues>({
    resolver: zodResolver(hostedGameSchema),
    defaultValues: {
      courtId: courts[0]?.courtId ?? "",
      date: today,
      startTime: "",
      durationHours: durations[0] ?? 1,
      capacity: "8",
      isPublic: true,
    },
  })
  const { control, register, formState } = form
  const errors = formState.errors
  const date = useWatch({ control, name: "date" })
  const startTime = useWatch({ control, name: "startTime" })
  const times = availableStartTimes(alignment, date, timezone, now, weeklyHours)

  // A chosen time that has since passed (or does not fit the new date) is cleared.
  useEffect(() => {
    if (startTime && !times.includes(startTime))
      form.setValue("startTime", "", { shouldValidate: false })
  }, [form, startTime, times])

  const onSubmit = form.handleSubmit(async (values) => {
    setProblem(null)
    if (!isRealLocalTime(values, timezone)) {
      form.setError("startTime", {
        message: "That time doesn’t exist on this date (clocks change).",
      })
      return
    }
    try {
      await create.mutateAsync(toHostedGameRequest(values, timezone))
      onDone()
    } catch (error: unknown) {
      setProblem(getApiErrorMessage(error, "Couldn’t create this game."))
    }
  })

  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={onSubmit}>
      <FormField
        error={errors.courtId?.message}
        htmlFor="game-court"
        label="Court"
      >
        <Controller
          control={control}
          name="courtId"
          render={({ field }) => (
            <Select onValueChange={field.onChange} value={field.value}>
              <SelectTrigger
                aria-describedby={errors.courtId ? "game-court-error" : undefined}
                aria-invalid={!!errors.courtId}
                className={CONTROL}
                id="game-court"
                onBlur={field.onBlur}
                ref={field.ref}
              >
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

      <div className="grid gap-5 sm:grid-cols-3 sm:gap-4">
        <FormField
          error={errors.date?.message}
          htmlFor="game-date"
          label="Date"
        >
          <Input
            className={CONTROL}
            id="game-date"
            aria-describedby={errors.date ? "game-date-error" : undefined}
            aria-invalid={!!errors.date}
            min={today}
            type="date"
            {...register("date")}
          />
        </FormField>
        <FormField
          error={errors.startTime?.message}
          hint={
            times.length === 0 ? "No start times left on this date." : undefined
          }
          htmlFor="game-start"
          label="Start"
        >
          <Controller
            control={control}
            name="startTime"
            render={({ field }) => (
              <Select
                disabled={times.length === 0}
                onValueChange={field.onChange}
                value={field.value}
              >
                <SelectTrigger
                  aria-describedby={errors.startTime ? "game-start-error" : undefined}
                  aria-invalid={!!errors.startTime}
                  className={CONTROL}
                  id="game-start"
                  onBlur={field.onBlur}
                  ref={field.ref}
                >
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
          error={errors.durationHours?.message}
          htmlFor="game-duration"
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
                <SelectTrigger
                  aria-describedby={errors.durationHours ? "game-duration-error" : undefined}
                  aria-invalid={!!errors.durationHours}
                  className={CONTROL}
                  id="game-duration"
                  onBlur={field.onBlur}
                  ref={field.ref}
                >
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

      <FormField
        error={errors.capacity?.message}
        hint={`${MIN_SEATS} to ${MAX_SEATS} players. Seats are free in RallyHub; collect any fee at the venue.`}
        htmlFor="game-capacity"
        label="Seats"
      >
        <Input
          className={CONTROL}
          id="game-capacity"
            aria-describedby={errors.capacity ? "game-capacity-error" : undefined}
            aria-invalid={!!errors.capacity}
          inputMode="numeric"
          {...register("capacity")}
        />
      </FormField>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface-2 px-4 py-3">
        <div>
          <label className="text-[13px] font-medium" htmlFor="game-public">
            List publicly
          </label>
          <p className="text-xs text-muted-foreground">
            Off means only people with the link can join.
          </p>
        </div>
        <Controller
          control={control}
          name="isPublic"
          render={({ field }) => (
            <Switch
              checked={field.value}
              id="game-public"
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
          disabled={create.isPending}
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
          {create.isPending ? "Creating…" : "Create game"}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** The venue's own limits decide what can be picked, so the form waits for them. */
function GameForm(props: FormProps): React.JSX.Element {
  const settings = useBookingSettings(props.venueId)
  if (settings.isPending) return <Skeleton className="h-48 w-full rounded-lg" />
  if (settings.isError)
    return (
      <div className="flex flex-col items-start gap-3" role="alert">
        <p className="text-[13px] text-muted-foreground">
          Couldn&apos;t load this venue&apos;s booking rules.
        </p>
        <Button
          className={DIALOG_BTN_OUTLINE}
          onClick={() => void settings.refetch()}
          type="button"
          variant="outline"
        >
          Try again
        </Button>
      </div>
    )
  return (
    <GameFields
      {...props}
      alignment={settings.data.startAlignment}
      maxDuration={settings.data.maxDurationHours}
      minDuration={settings.data.minDurationHours}
      weeklyHours={settings.data.weeklyHours}
    />
  )
}

function CreateGameDialog({
  open,
  onOpenChange,
  venueId,
  timezone,
  courts,
}: Omit<FormProps, "onDone"> & {
  open: boolean
  onOpenChange: (open: boolean) => void
}): React.JSX.Element {
  // Closing mid-request would hide a game that still gets created.
  const pending = useIsMutating({ mutationKey: createGameKey(venueId) }) > 0
  return (
    <Dialog
      onOpenChange={(next) => (next || !pending) && onOpenChange(next)}
      open={open}
    >
      <DialogContent className={DIALOG_CONTENT}>
        <DialogHeader>
          <DialogTitle>Create a game</DialogTitle>
          <DialogDescription>
            Your venue hosts it. The court is blocked for this time and players
            join seat by seat.
          </DialogDescription>
        </DialogHeader>
        <GameForm
          courts={courts}
          onDone={() => onOpenChange(false)}
          timezone={timezone}
          venueId={venueId}
        />
      </DialogContent>
    </Dialog>
  )
}

export { CreateGameDialog }
