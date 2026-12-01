export type CellState =
  | "held"
  | "past"
  | "booked"
  | "closed"
  | "openplay"
  | "available"

export function formatHour(hour: number): string {
  const h24 = ((hour % 24) + 24) % 24
  const suffix = h24 < 12 ? "AM" : "PM"
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12} ${suffix}`
}
