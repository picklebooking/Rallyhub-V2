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

export {
  durationOptions,
  manualPaymentChip,
  playerDisplayName,
  startTimeOptions,
}
export type { ManualPaymentChip }
