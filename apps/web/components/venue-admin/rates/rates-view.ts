import {
  DAYS,
  TIME_OPTIONS,
  timeLabel,
  windowMinutes,
  type DayKey,
} from "@/lib/venue-admin/booking-settings-form"
import type { RatesHoursValues } from "@/lib/validations/rates-hours"

type PreviewLine = { title: string; detail: string }
type PreviewModel = {
  today: PreviewLine & { open: boolean }
  price: PreviewLine
  ahead: PreviewLine
}

function formatPeso(amount: string): string {
  const value = Number(amount)
  if (!amount.trim() || !Number.isFinite(value)) return "—"
  return `₱${value.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`
}

/** "16 hours", "1 hour", "16.5 hours" for an open day. */
function hoursLabel(opensAt: string, closesAt: string): string {
  const hours = windowMinutes(opensAt, closesAt) / 60
  return `${hours} ${hours === 1 ? "hour" : "hours"}`
}

function weekdayKey(now: Date, timezone: string): DayKey {
  const name = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: timezone,
  })
    .format(now)
    .toLowerCase()
  return DAYS.find((day) => day.key === name)?.key ?? "monday"
}

/** What players see, computed from the saved settings. */
function buildPreview(
  saved: RatesHoursValues,
  timezone: string,
  now: Date
): PreviewModel {
  const key = weekdayKey(now, timezone)
  const day = saved.days.find((d) => d.key === key)
  const base = formatPeso(saved.hourlyRate)
  const hasBase = base !== "—"
  const evening = saved.eveningRate.trim()
    ? formatPeso(saved.eveningRate)
    : null

  return {
    today: day?.open
      ? {
          open: true,
          title: day.isOpen24Hours ? "Open 24 hours" : "Open today",
          detail: day.isOpen24Hours
            ? day.opensAt === "00:00"
              ? "Bookings available all day"
              : `${timeLabel(day.opensAt)} to ${timeLabel(day.closesAt)} next day`
            : `${timeLabel(day.opensAt)} to ${day.closesAt === "00:00" ? "12:00 AM (midnight)" : timeLabel(day.closesAt)}`,
        }
      : { open: false, title: "Closed today", detail: "Back tomorrow" },
    price: hasBase
      ? {
          title: `From ${evening && Number(saved.eveningRate) < Number(saved.hourlyRate) ? evening : base} per hour`,
          detail: evening
            ? `${evening} after ${timeLabel(saved.eveningStart)}`
            : "Same rate all day",
        }
      : {
          title: "Rates not set",
          detail: "Set an hourly rate to open bookings",
        },
    ahead: {
      title: `Book up to ${saved.horizonDays} days ahead`,
      detail:
        saved.startAlignment === "HOUR"
          ? "Bookings start on the hour"
          : "Bookings start on the hour or half hour",
    },
  }
}

/** Half-hour times, plus the saved value when it falls between them. */
function timeSelectOptions(
  current: string
): { value: string; label: string }[] {
  const times = TIME_OPTIONS.includes(current)
    ? TIME_OPTIONS
    : [...TIME_OPTIONS, current].sort()
  return times.map((time) => ({ value: time, label: timeLabel(time) }))
}

export { buildPreview, formatPeso, hoursLabel, timeSelectOptions }
export type { PreviewModel }
