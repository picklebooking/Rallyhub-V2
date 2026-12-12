export type CellState =
  | "held"
  | "past"
  | "booked"
  | "closed"
  | "openplay"
  | "available"

export function formatHour(hour: number): string {
  const totalMinutes = ((Math.round(hour * 60) % 1440) + 1440) % 1440
  const h24 = Math.floor(totalMinutes / 60)
  const minute = totalMinutes % 60
  const suffix = h24 < 12 ? "AM" : "PM"
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}${minute ? `:${String(minute).padStart(2, "0")}` : ""} ${suffix}`
}
