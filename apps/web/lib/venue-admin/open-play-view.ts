/** Seats taken as a whole percentage, clamped to 0 to 100. */
function fillPercent(confirmedSeats: number, capacity: number): number {
  if (capacity <= 0) return 0
  return Math.max(0, Math.min(100, Math.round((confirmedSeats / capacity) * 100)))
}

export { fillPercent }
