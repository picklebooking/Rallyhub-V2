import type { VenueClosure } from "@workspace/shared"

import { REASON_LABEL } from "@/lib/validations/venue-closure"
import { formatRange, shiftDate } from "@/lib/venue-admin/dashboard-view"

type ClosureTone = "bad" | "warn" | "primary"

function isActive(closure: VenueClosure, now: Date): boolean {
  return new Date(closure.startsAt) <= now && now < new Date(closure.endsAt)
}

/** Active closures read as urgent, ones within a week as a heads-up. */
function closureTone(
  closure: VenueClosure,
  now: Date | null,
  today: string | null
): ClosureTone {
  if (now && isActive(closure, now)) return "bad"
  if (today && closure.localDate <= shiftDate(today, 7)) return "warn"
  return "primary"
}

/** "Court 3 · Resurfacing" or "Whole venue · Holiday". */
function closureTitle(
  closure: VenueClosure,
  courtNames: ReadonlyMap<string, string>
): string {
  const target =
    closure.scope === "VENUE"
      ? "Whole venue"
      : closure.courtIds.map((id) => courtNames.get(id) ?? "Court").join(", ")
  return `${target} · ${closure.note?.trim() || REASON_LABEL[closure.reason]}`
}

/** "Today, 8:00 AM to 12:00 PM", "Dec 9, all day". */
function closureWhen(
  closure: VenueClosure,
  today: string | null,
  timezone: string
): string {
  const day =
    closure.localDate === today
      ? "Today"
      : new Intl.DateTimeFormat("en-US", {
          timeZone: "UTC",
          month: "short",
          day: "numeric",
        }).format(new Date(`${closure.localDate}T00:00:00Z`))
  return `${day}, ${
    closure.allDay
      ? "all day"
      : formatRange(closure.startsAt, closure.endsAt, timezone)
  }`
}

export { closureTitle, closureTone, closureWhen, isActive }
