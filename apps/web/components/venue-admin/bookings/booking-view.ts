import type { ReservationStatus } from "@workspace/shared"

import type { AdminReservation } from "@/components/venue-admin/reservation-review-dialog"
import { STATUS_LABELS } from "@/lib/venue-admin/bookings-filters"

type ChipTone = "neutral" | "ok" | "warn" | "bad" | "info" | "primary"
type Chip = { tone: ChipTone; label: string }

const STATUS_TONES: Record<ReservationStatus, ChipTone> = {
  AWAITING_PAYMENT: "warn",
  PAYMENT_SUBMITTED: "warn",
  CONFIRMED: "ok",
  CANCELLED: "bad",
  EXPIRED: "neutral",
}

function statusChip(status: ReservationStatus): Chip {
  return { tone: STATUS_TONES[status], label: STATUS_LABELS[status] }
}

/** Payment state only: the API has no payment method. */
function paymentChip(status: ReservationStatus): Chip | null {
  switch (status) {
    case "CONFIRMED":
      return { tone: "ok", label: "Paid" }
    case "PAYMENT_SUBMITTED":
      return { tone: "warn", label: "Proof uploaded" }
    case "AWAITING_PAYMENT":
      return { tone: "warn", label: "Awaiting proof" }
    default:
      return null
  }
}

function isActionable(status: ReservationStatus): boolean {
  return status === "PAYMENT_SUBMITTED" || status === "AWAITING_PAYMENT"
}

function localDate(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(
    new Date(iso)
  )
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function timeParts(
  iso: string,
  timezone: string
): { time: string; period: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(iso))
  const get = (type: string): string =>
    parts.find((p) => p.type === type)?.value ?? ""
  return { time: `${get("hour")}:${get("minute")}`, period: get("dayPeriod") }
}

/** "Today, 7:00 – 8:00 AM" in the venue's time zone. */
function formatBookingWhen(
  reservation: AdminReservation,
  today: string | undefined
): string {
  const first = reservation.items[0]
  if (!first) return "—"
  const tz = reservation.venue.timezone
  try {
    const day = localDate(first.start, tz)
    let dayLabel: string
    if (today && day === today) dayLabel = "Today"
    else if (today && day === addDays(today, 1)) dayLabel = "Tomorrow"
    else
      dayLabel = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(new Date(first.start))
    const start = timeParts(first.start, tz)
    const end = timeParts(first.end, tz)
    const range =
      start.period === end.period
        ? `${start.time} – ${end.time} ${end.period}`
        : `${start.time} ${start.period} – ${end.time} ${end.period}`
    return `${dayLabel}, ${range}`
  } catch {
    return "Time unavailable"
  }
}

function courtLabel(reservation: AdminReservation): string {
  const first = reservation.items[0]
  if (!first) return "—"
  const more = reservation.items.length - 1
  return more > 0 ? `${first.courtName} +${more} more` : first.courtName
}

/** First page numbers, a gap, and the last page: `1 2 3 … 13`. */
function pageItems(page: number, pages: number): (number | "gap")[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, i) => i + 1)
  const near = new Set([1, 2, 3, pages, page - 1, page, page + 1])
  const sorted = [...near]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b)
  const out: (number | "gap")[] = []
  sorted.forEach((n, i) => {
    const prev = sorted[i - 1]
    if (prev !== undefined && n - prev > 1) out.push("gap")
    out.push(n)
  })
  return out
}

/** First and last day of the month containing a `YYYY-MM-DD` date. */
function monthRange(date: string): { from: string; to: string } {
  const from = `${date.slice(0, 7)}-01`
  const next = new Date(`${from}T00:00:00Z`)
  next.setUTCMonth(next.getUTCMonth() + 1)
  next.setUTCDate(0)
  return { from, to: next.toISOString().slice(0, 10) }
}

export {
  courtLabel,
  formatBookingWhen,
  isActionable,
  monthRange,
  pageItems,
  paymentChip,
  statusChip,
}
