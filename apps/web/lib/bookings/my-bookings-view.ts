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
