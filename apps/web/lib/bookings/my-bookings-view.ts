import type { PlayerReservationSummary } from "@workspace/shared"

function earliestStart(reservation: PlayerReservationSummary): number {
  return Math.min(...reservation.items.map((item) => Date.parse(item.start)))
}

export function selectMyBookings(
  reservations: readonly PlayerReservationSummary[],
): PlayerReservationSummary[] {
  return [...reservations].sort((left, right) => {
    return (
      earliestStart(left) - earliestStart(right) ||
      left.reference.localeCompare(right.reference)
    )
  })
}

type MyBookingsGroupId = "payment" | "review" | "confirmed" | "ended"

type MyBookingsGroup = {
  id: MyBookingsGroupId
  title: string
  description: string
  reservations: PlayerReservationSummary[]
}

const GROUPS: Omit<MyBookingsGroup, "reservations">[] = [
  {
    id: "payment",
    title: "Needs your payment",
    description: "Pay before the hold ends to keep your court time.",
  },
  {
    id: "review",
    title: "Waiting on the venue",
    description: "You've paid. The venue is checking your proof.",
  },
  {
    id: "confirmed",
    title: "Confirmed",
    description: "See you on court.",
  },
  {
    id: "ended",
    title: "Cancelled or expired",
    description: "These no longer hold a court.",
  },
]

const GROUP_OF: Record<PlayerReservationSummary["status"], MyBookingsGroupId> = {
  AWAITING_PAYMENT: "payment",
  PAYMENT_SUBMITTED: "review",
  CONFIRMED: "confirmed",
  CANCELLED: "ended",
  EXPIRED: "ended",
}

/**
 * Splits bookings by what the player has to do next, soonest first inside
 * each group. Groups with nothing in them are left out.
 */
export function groupMyBookings(
  reservations: readonly PlayerReservationSummary[],
): MyBookingsGroup[] {
  const sorted = selectMyBookings(reservations)
  return GROUPS.map((group) => ({
    ...group,
    reservations: sorted.filter((r) => GROUP_OF[r.status] === group.id),
  })).filter((group) => group.reservations.length > 0)
}

/** The calendar date (YYYY-MM-DD) an instant falls on in a time zone, or null if the zone is unknown. */
function zonedDate(ms: number, timeZone: string): string | null {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date(ms))
  } catch {
    return null
  }
}

/** "Today", "Tomorrow", "In 3 days" or "Past", by calendar day in the venue's time zone. Empty if the zone is unknown. */
export function relativeDayLabel(
  iso: string,
  timeZone: string,
  nowMs: number,
): string {
  const day = zonedDate(Date.parse(iso), timeZone)
  const today = zonedDate(nowMs, timeZone)
  if (!day || !today) return ""
  const diff = Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000)
  if (diff < 0) return "Past"
  if (diff === 0) return "Today"
  if (diff === 1) return "Tomorrow"
  return `In ${diff} days`
}

export type { MyBookingsGroup, MyBookingsGroupId }
