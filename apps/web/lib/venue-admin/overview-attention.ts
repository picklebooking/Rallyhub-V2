import type {
  VenueClosure,
  VenueClosureReason,
  VenueDashboardCourt,
} from "@workspace/shared"

import { formatClock } from "./dashboard-view.ts"

const REASON_LABEL: Record<VenueClosureReason, string> = {
  MAINTENANCE: "Maintenance",
  WEATHER: "Weather",
  PRIVATE_EVENT: "Private event",
  HOLIDAY: "Holiday",
  OTHER: "Other",
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

/** Closures that have not ended yet; with no clock yet, every closure counts. */
function activeClosures(
  closures: readonly VenueClosure[],
  now: Date | null
): VenueClosure[] {
  return closures.filter(
    (closure) => !now || Date.parse(closure.endsAt) > now.getTime()
  )
}

/** Bookings reserved but not yet paid, soonest first. */
function unpaidBlocks(
  courts: readonly VenueDashboardCourt[],
  now: Date | null
): { courtName: string; start: string }[] {
  return courts
    .flatMap((court) =>
      court.blocks
        .filter(
          (block) =>
            block.status === "AWAITING_PAYMENT" &&
            (!now || Date.parse(block.end) > now.getTime())
        )
        .map((block) => ({ courtName: court.name, start: block.start }))
    )
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
}

function closureCourtNames(
  closure: VenueClosure,
  courts: readonly VenueDashboardCourt[]
): string {
  if (closure.scope === "VENUE") return "The venue"
  const names = closure.courtIds
    .map((id) => courts.find((court) => court.courtId === id)?.name)
    .filter((name): name is string => !!name)
  if (names.length === 0) return "A court"
  if (names.length <= 2) return names.join(" and ")
  return `${names.length} courts`
}

function closureTitle(
  closure: VenueClosure,
  courts: readonly VenueDashboardCourt[],
  timezone: string
): string {
  const who = closureCourtNames(closure, courts)
  const verb = who.endsWith("courts") || who.includes(" and ") ? "are" : "is"
  return closure.allDay
    ? `${who} ${verb} closed all day`
    : `${who} ${verb} closed until ${formatClock(closure.endsAt, timezone)}`
}

function closureSubtitle(closure: VenueClosure): string {
  const reason = REASON_LABEL[closure.reason]
  return closure.note ? `${reason}, ${closure.note}` : reason
}

/** Subtitle for the payment-proof row. */
function oldestProofText(minutes: number | null, wait: string): string {
  return minutes === null
    ? "Waiting for your review"
    : `Oldest uploaded ${wait} ago`
}

/** The summary line under the "Needs your action" count. */
function actionSummary(counts: {
  payments: number
  bookings: number
  closures: number
}): string {
  const parts = [
    counts.payments > 0 ? plural(counts.payments, "payment", "payments") : null,
    counts.bookings > 0 ? plural(counts.bookings, "booking", "bookings") : null,
    counts.closures > 0 ? plural(counts.closures, "closure", "closures") : null,
  ].filter((part): part is string => part !== null)
  return parts.length === 0 ? "Nothing waiting on you" : parts.join(", ")
}

export {
  actionSummary,
  activeClosures,
  closureSubtitle,
  closureTitle,
  oldestProofText,
  plural,
  unpaidBlocks,
}
