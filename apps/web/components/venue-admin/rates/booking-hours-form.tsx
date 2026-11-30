"use client"

import { useCallback, useMemo, useState } from "react"
import type {
  BookingStartAlignment,
  VenueBookingSettingsResponse,
} from "@workspace/shared"

import type { ColumnDef } from "@tanstack/react-table"
import { Button } from "@workspace/ui/components/button"
import { DataTable } from "@workspace/ui/components/data-table"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Switch } from "@workspace/ui/components/switch"

import { useSaveBookingSettings } from "@/hooks/venue-admin/use-booking-settings"
import {
  TIME_OPTIONS,
  timeLabel,
  toForm,
  toRequest,
  type BookingSettingsForm,
  type DayForm,
  type FormErrors,
} from "@/lib/venue-admin/booking-settings-form"

function TimeSelect({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (value: string) => void
  value: string
}) {
  return (
    <Select onValueChange={onChange} value={value}>
      <SelectTrigger aria-label={label} className="w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="site-theme font-workspace max-h-72">
        {TIME_OPTIONS.map((time) => (
          <SelectItem key={time} value={time}>
            {timeLabel(time)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function NumberField({
  error,
  id,
  label,
  onChange,
  suffix,
  value,
}: {
  error?: string
  id: string
  label: string
  onChange: (value: string) => void
  suffix: string
  value: string
}) {
  return (
    <div className="flex min-w-40 flex-1 flex-col gap-1.5">
      <label className="text-sm font-medium" htmlFor={id}>
        {label}
      </label>
      <div className="flex items-center gap-2">
        <Input
          aria-describedby={error ? `${id}-error` : undefined}
          aria-invalid={error ? true : undefined}
          className="min-h-11 w-24"
          id={id}
          inputMode="numeric"
          onChange={(event) => onChange(event.target.value)}
          value={value}
        />
        <span className="text-sm text-muted-foreground">{suffix}</span>
      </div>
      {error ? (
        <p className="text-sm text-destructive" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function Editor({
  settings,
  venueId,
}: {
  settings: VenueBookingSettingsResponse
  venueId: string
}) {
  const save = useSaveBookingSettings(venueId)
  const [form, setForm] = useState<BookingSettingsForm>(() => toForm(settings))
  const [errors, setErrors] = useState<FormErrors>({})

  const setDay = useCallback(
    (key: DayForm["key"], patch: Partial<DayForm>) =>
      setForm((prev) => ({
        ...prev,
        days: prev.days.map((day) =>
          day.key === key ? { ...day, ...patch } : day
        ),
      })),
    []
  )

  const columns = useMemo<ColumnDef<DayForm>[]>(
    () => [
      {
        id: "day",
        header: "Day",
        cell: ({ row }) => (
          <div className="whitespace-normal">
            <span className="font-medium">{row.original.label}</span>
            {errors[row.original.key] ? (
              <span
                className="mt-1 block text-sm text-destructive"
                role="alert"
              >
                {errors[row.original.key]}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        id: "open",
        header: "Open",
        cell: ({ row }) => (
          <label className="flex min-h-9 items-center gap-2 text-sm">
            <Switch
              aria-label={`${row.original.label} open`}
              checked={row.original.open}
              onCheckedChange={(open) => setDay(row.original.key, { open })}
            />
            {row.original.open ? "Open" : "Closed"}
          </label>
        ),
      },
      {
        id: "opensAt",
        header: "Opens",
        cell: ({ row }) =>
          row.original.open ? (
            <TimeSelect
              label={`${row.original.label} opens`}
              onChange={(opensAt) => setDay(row.original.key, { opensAt })}
              value={row.original.opensAt}
            />
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "closesAt",
        header: "Closes",
        cell: ({ row }) =>
          row.original.open ? (
            <TimeSelect
              label={`${row.original.label} closes`}
              onChange={(closesAt) => setDay(row.original.key, { closesAt })}
              value={row.original.closesAt}
            />
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
    ],
    [errors, setDay]
  )

  return (
    <form
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault()
        const result = toRequest(form)
        if (!result.ok) {
          setErrors(result.errors)
          return
        }
        setErrors({})
        save.mutate(result.request)
      }}
    >
      <fieldset>
        <legend className="font-heading text-xl font-semibold tracking-[-0.02em]">
          Opening hours
        </legend>
        <p className="mt-1 text-sm text-muted-foreground">
          Times are in {settings.timezone}. A closing time at or before the
          opening time means you stay open past midnight.
        </p>
        <div className="mt-4">
          <DataTable
            columns={columns}
            data={form.days}
            hideColumnToggle
            hidePagination
            popoverClassName="site-theme font-workspace"
          />
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-heading text-xl font-semibold tracking-[-0.02em]">
          Booking rules
        </legend>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-4">
          <NumberField
            error={errors.min}
            id="min-duration"
            label="Shortest booking"
            onChange={(minDurationHours) =>
              setForm((prev) => ({ ...prev, minDurationHours }))
            }
            suffix="hours"
            value={form.minDurationHours}
          />
          <NumberField
            error={errors.max}
            id="max-duration"
            label="Longest booking"
            onChange={(maxDurationHours) =>
              setForm((prev) => ({ ...prev, maxDurationHours }))
            }
            suffix="hours"
            value={form.maxDurationHours}
          />
          <NumberField
            error={errors.horizon}
            id="horizon"
            label="Book up to"
            onChange={(horizonDays) =>
              setForm((prev) => ({ ...prev, horizonDays }))
            }
            suffix="days ahead"
            value={form.horizonDays}
          />
          <div className="flex min-w-48 flex-1 flex-col gap-1.5">
            <span className="text-sm font-medium" id="alignment-label">
              Bookings can start
            </span>
            <Select
              onValueChange={(value) =>
                setForm((prev) => ({
                  ...prev,
                  startAlignment: value as BookingStartAlignment,
                }))
              }
              value={form.startAlignment}
            >
              <SelectTrigger
                aria-labelledby="alignment-label"
                className="min-h-11 w-full max-w-60"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="site-theme font-workspace">
                <SelectItem value="HOUR">On the hour</SelectItem>
                <SelectItem value="HALF_HOUR">
                  On the hour or half hour
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          className="min-h-11 rounded-full px-6"
          isLoading={save.isPending}
          type="submit"
        >
          {save.isPending ? "Saving…" : "Save hours and rules"}
        </Button>
        {settings.isDefault ? (
          <p className="text-sm text-muted-foreground">
            These are the default settings. Saving makes them yours.
          </p>
        ) : null}
      </div>
    </form>
  )
}

export { Editor as BookingHoursForm }
