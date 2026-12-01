import type {
  BookingStartAlignment,
  DayHours,
  PutVenueBookingSettingsRequest,
  VenueBookingSettingsResponse,
  WeeklyHours,
} from "@workspace/shared"

const DAYS = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
] as const satisfies readonly { key: keyof WeeklyHours; label: string }[]

type DayKey = (typeof DAYS)[number]["key"]
type DayForm = {
  key: DayKey
  label: string
  open: boolean
  isOpen24Hours: boolean
  opensAt: string
  closesAt: string
}
type BookingSettingsForm = {
  days: DayForm[]
  minDurationHours: string
  maxDurationHours: string
  horizonDays: string
  startAlignment: BookingStartAlignment
}
type FormErrors = Partial<Record<"min" | "max" | "horizon" | DayKey, string>>

const DEFAULT_OPENS = "06:00"
const DEFAULT_CLOSES = "22:00"
const MAX_DURATION = 24
const MAX_HORIZON = 365

/** Half-hour options, "00:00" to "23:30". As a closing time, "00:00" means midnight. */
const TIME_OPTIONS: string[] = Array.from({ length: 48 }, (_, i) => {
  const h = String(Math.floor(i / 2)).padStart(2, "0")
  return `${h}:${i % 2 === 0 ? "00" : "30"}`
})

function toMinutes(value: string): number {
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
}

function timeLabel(value: string): string {
  const minutes = toMinutes(value)
  const h24 = Math.floor(minutes / 60)
  const m = minutes % 60
  const suffix = h24 < 12 ? "AM" : "PM"
  const h = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h}:${String(m).padStart(2, "0")} ${suffix}`
}

function toForm(settings: VenueBookingSettingsResponse): BookingSettingsForm {
  return {
    days: DAYS.map(({ key, label }) => {
      const hours: DayHours | null = settings.weeklyHours[key]
      return {
        key,
        label,
        open: hours !== null,
        isOpen24Hours: hours?.isOpen24Hours ?? false,
        opensAt: hours?.opensAt ?? DEFAULT_OPENS,
        closesAt: hours?.closesAt ?? DEFAULT_CLOSES,
      }
    }),
    minDurationHours: String(settings.minDurationHours),
    maxDurationHours: String(settings.maxDurationHours),
    horizonDays: String(settings.horizonDays),
    startAlignment: settings.startAlignment,
  }
}

function parseWhole(value: string): number | null {
  return /^\d+$/.test(value.trim()) ? Number(value.trim()) : null
}

/** Open length in minutes; a close at or before the open runs past midnight. */
function windowMinutes(opensAt: string, closesAt: string): number {
  return (toMinutes(closesAt) - toMinutes(opensAt) + 1440) % 1440 || 1440
}

function toRequest(
  form: BookingSettingsForm
):
  | { ok: true; request: PutVenueBookingSettingsRequest }
  | { ok: false; errors: FormErrors } {
  const errors: FormErrors = {}
  const min = parseWhole(form.minDurationHours)
  const max = parseWhole(form.maxDurationHours)
  const horizon = parseWhole(form.horizonDays)

  if (min === null || min < 1 || min > MAX_DURATION)
    errors.min = `Enter a whole number from 1 to ${MAX_DURATION}.`
  if (max === null || max < 1 || max > MAX_DURATION)
    errors.max = `Enter a whole number from 1 to ${MAX_DURATION}.`
  else if (min !== null && !errors.min && max < min)
    errors.max = "Must be at least the shortest booking."
  if (horizon === null || horizon < 1 || horizon > MAX_HORIZON)
    errors.horizon = `Enter a whole number from 1 to ${MAX_HORIZON}.`

  for (const day of form.days) {
    if (!day.open || day.isOpen24Hours) continue
    if (day.opensAt === day.closesAt) {
      errors[day.key] =
        "Opening and closing times must be different. Choose Open 24 hours for all-day availability."
      continue
    }
    if (
      min !== null &&
      !errors.min &&
      windowMinutes(day.opensAt, day.closesAt) < min * 60
    )
      errors[day.key] = "Opening hours are shorter than the shortest booking."
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  const weeklyHours = Object.fromEntries(
    form.days.map((day) => [
      day.key,
      day.open
        ? {
            opensAt: day.opensAt,
            closesAt: day.closesAt,
            ...(day.isOpen24Hours ? { isOpen24Hours: true } : {}),
          }
        : null,
    ])
  ) as WeeklyHours

  return {
    ok: true,
    request: {
      minDurationHours: min as number,
      maxDurationHours: max as number,
      horizonDays: horizon as number,
      startAlignment: form.startAlignment,
      weeklyHours,
    },
  }
}

export { DAYS, TIME_OPTIONS, timeLabel, toForm, toRequest, windowMinutes }
export type { BookingSettingsForm, DayForm, DayKey, FormErrors }
