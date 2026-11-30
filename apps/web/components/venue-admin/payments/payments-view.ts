import type { ReservationStatus } from "@workspace/shared"

import type { AdminReservation } from "@/components/venue-admin/reservation-review-dialog"
import { sumPrices } from "@/lib/booking/money"
import { formatWait } from "@/lib/venue-admin/dashboard-view"

type PaymentsTab = "needs-review" | "verified" | "all"

/** Status filter per tab; "All" sends no status. */
const TAB_STATUS: Record<PaymentsTab, ReservationStatus | undefined> = {
  "needs-review": "PAYMENT_SUBMITTED",
  verified: "CONFIRMED",
  all: undefined,
}

const TAB_EMPTY: Record<PaymentsTab, string> = {
  "needs-review": "Nothing to review. Payments players report will show up here.",
  verified: "No verified payments yet.",
  all: "No payments yet. They appear here as players reserve.",
}

function minutesSince(iso: string, now: Date): number {
  return Math.max(0, Math.round((now.getTime() - Date.parse(iso)) / 60_000))
}

/** "12 min ago", "2h ago"; falls back to a dash without a timestamp. */
function agoText(iso: string | null, now: Date | null): string {
  if (!iso || !now) return "—"
  const minutes = minutesSince(iso, now)
  return minutes < 1 ? "Just now" : `${formatWait(minutes)} ago`
}

/** When the player acted: proof submitted, else confirmed, else nothing yet. */
function uploadedAt(row: AdminReservation): string | null {
  return row.submittedAt ?? row.confirmedAt
}

function totalOf(rows: readonly AdminReservation[]): string {
  return sumPrices(rows.map((row) => row.total))
}

/** Venue-local calendar date of an instant, YYYY-MM-DD. */
function localDay(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(
    new Date(iso)
  )
}

function confirmedOn(
  rows: readonly AdminReservation[],
  day: string
): AdminReservation[] {
  return rows.filter(
    (row) =>
      row.confirmedAt !== null &&
      localDay(row.confirmedAt, row.venue.timezone) === day
  )
}

export {
  TAB_EMPTY,
  TAB_STATUS,
  agoText,
  confirmedOn,
  minutesSince,
  totalOf,
  uploadedAt,
}
export type { PaymentsTab }
