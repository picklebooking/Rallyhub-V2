import { localDate } from "./dashboard-view.ts"

/** Seats taken as a whole percentage, clamped to 0 to 100. */
function fillPercent(confirmedSeats: number, capacity: number): number {
  if (capacity <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((confirmedSeats / capacity) * 100)))
}

/** A game can be cancelled only before it starts. */
function hasStarted(start: string, now: Date | null): boolean {
  return now !== null && new Date(start).getTime() <= now.getTime()
}

/** The requested week date, or today where the venue is. */
function weekAnchor(
  requested: string | null,
  now: Date,
  timezone: string | undefined
): string {
  if (requested && /^\d{4}-\d{2}-\d{2}$/.test(requested)) return requested
  return localDate(now, timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone)
}

export { fillPercent, hasStarted, weekAnchor }
