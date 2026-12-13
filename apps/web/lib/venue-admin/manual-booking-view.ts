import type {
  BookingStartAlignment,
  DayHours,
  WeeklyHours,
} from "@workspace/shared"

type ChipTone = "neutral" | "ok" | "warn" | "bad" | "info" | "primary"
type ManualPaymentChip = { tone: ChipTone; label: string }

/** Payment state of a booking the venue entered by hand: it is settled at the counter or not at all. */
function manualPaymentChip(
  isPaid: boolean,
  isVenueHosted = false
): ManualPaymentChip {
  // A venue-hosted game has nothing to collect.
  if (isVenueHosted) return { tone: "neutral", label: "No charge" }
  return isPaid
    ? { tone: "ok", label: "Paid at counter" }
    : { tone: "warn", label: "Unpaid" }
}

/** Guest rows have no account, so the API sends the guest's name (or nothing). */
function playerDisplayName(player: {
  name: string | null
  email: string
}): string {
  return player.name?.trim() || player.email.trim() || "Walk-in"
}

/** Whole-hour durations the venue allows. */
function durationOptions(min: number, max: number): number[] {
  const first = Math.max(1, Math.ceil(min))
  const last = Math.max(first, Math.floor(max))
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
}

/** Clock choices on opening phases, plus optional staff :00/:30 starts. */
function startTimeOptions(
  alignment: BookingStartAlignment,
  openingMinutes: readonly number[] = [0]
): string[] {
  const phases = new Set(openingMinutes.map((minute) => minute % 60))
  if (alignment === "HALF_HOUR") {
    phases.add(0)
    phases.add(30)
  }
  return Array.from({ length: 1440 }, (_, minute) => minute)
    .filter((minute) => phases.has(minute % 60))
    .map((minutes) => {
      return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
    })
}

/** "HH:mm" on the venue's clock for an instant. */
function venueClock(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now)
}

/**
 * Start times a booking can still use. For today (on the venue's calendar) the
 * times that have already begun are dropped, since the API rejects a start in
 * the past; any other date keeps the whole grid.
 */
function availableStartTimes(
  alignment: BookingStartAlignment,
  date: string,
  timeZone: string,
  now: Date,
  weeklyHours: WeeklyHours
): string[] {
  const day = new Date(`${date}T12:00:00Z`)
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(day.getTime()) ||
    day.toISOString().slice(0, 10) !== date
  )
    return []
  const days = [
    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
  ] as const
  const index = day.getUTCDay()
  const minutes = (value: string) =>
    Number(value.slice(0, 2)) * 60 + Number(value.slice(3))
  const midnightFullDay = (hours: DayHours | null) =>
    hours?.opensAt === "00:00" &&
    (hours.isOpen24Hours || hours.closesAt === "00:00")
  const windows = [0, -1].flatMap((offset) => {
    const weekday = (index + offset + 7) % 7
    const hours = weeklyHours[days[weekday]!]
    if (!hours) return []
    const opening = minutes(hours.opensAt)
    const closing = minutes(hours.closesAt)
    const start = offset * 1440 + opening
    let end = midnightFullDay(hours)
      ? offset * 1440 + 1440
      : offset * 1440 + closing + (closing <= opening ? 1440 : 0)
    if (
      midnightFullDay(hours) &&
      midnightFullDay(weeklyHours[days[(weekday + 1) % 7]!])
    )
      end += 60
    return [{ start, end, opening }]
  })
  const all = startTimeOptions(
    alignment,
    windows.map((window) => window.opening)
  ).filter((time) => {
    const start = minutes(time)
    return windows.some(
      (window) =>
        start >= window.start &&
        start + 60 <= window.end &&
        ((start - window.opening) % 60 === 0 ||
          (alignment === "HALF_HOUR" && start % 30 === 0))
    )
  })
  const today = new Intl.DateTimeFormat("en-CA", { timeZone }).format(now)
  if (date !== today) return all
  const clock = venueClock(now, timeZone)
  return all.filter((time) => time > clock)
}

export {
  availableStartTimes,
  durationOptions,
  manualPaymentChip,
  playerDisplayName,
  startTimeOptions,
}
export type { ManualPaymentChip }
