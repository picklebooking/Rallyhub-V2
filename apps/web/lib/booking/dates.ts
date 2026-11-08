const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export type RailDay = {
  index: number
  iso: string
  /** "Today" for index 0, otherwise the weekday. */
  dow: string
  num: string
  /** "Today, Nov 7" / "Sun, Nov 8" */
  longLabel: string
}

function pad(n: number): string {
  return String(n).padStart(2, "0")
}

/** Asia/Manila has no DST, so a fixed +8h shift read through UTC getters is exact. */
export function getManilaNow(now: Date): { iso: string; hour: number } {
  const d = new Date(now.getTime() + MANILA_OFFSET_MS)
  return {
    iso: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    hour: d.getUTCHours(),
  }
}

export function buildDateRail(now: Date, count = 14): RailDay[] {
  const start = new Date(now.getTime() + MANILA_OFFSET_MS)
  return Array.from({ length: count }, (_, index) => {
    const d = new Date(start.getTime() + index * DAY_MS)
    const dow = index === 0 ? "Today" : (DOW[d.getUTCDay()] ?? "")
    const num = d.getUTCDate()
    return {
      index,
      iso: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(num)}`,
      dow,
      num: String(num),
      longLabel: `${dow}, ${MONTH[d.getUTCMonth()]} ${num}`,
    }
  })
}
