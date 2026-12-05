import type { BookingStartAlignment } from "@workspace/shared"

type ChipTone = "neutral" | "ok" | "warn" | "bad" | "info" | "primary"
type ManualPaymentChip = { tone: ChipTone; label: string }

/** Payment state of a booking the venue entered by hand: it is settled at the counter or not at all. */
function manualPaymentChip(isPaid: boolean): ManualPaymentChip {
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

/** Start times on the venue's slot grid, "00:00" to "23:30". */
function startTimeOptions(alignment: BookingStartAlignment): string[] {
  const step = alignment === "HOUR" ? 60 : 30
  return Array.from({ length: 1440 / step }, (_, i) => {
    const minutes = i * step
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
  now: Date
): string[] {
  const all = startTimeOptions(alignment)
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
