const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const MONTH = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]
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

/** Calendar dates from the venue zone, independent of the player's browser zone. */
export function venueDate(now: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now)
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ""
  return `${part("year")}-${part("month")}-${part("day")}`
}
export function buildVenueDateRail(
  now: Date,
  timeZone: string,
  count = 14
): RailDay[] {
  const today = venueDate(now, timeZone)
  const start = Date.parse(`${today}T12:00:00Z`)
  return Array.from({ length: count }, (_, index) => {
    const d = new Date(start + index * DAY_MS)
    const iso = d.toISOString().slice(0, 10)
    const dow = index === 0 ? "Today" : DOW[d.getUTCDay()]!
    return {
      index,
      iso,
      dow,
      num: String(d.getUTCDate()),
      longLabel: `${dow}, ${MONTH[d.getUTCMonth()]} ${d.getUTCDate()}`,
    }
  })
}

/** Adds calendar days to a "YYYY-MM-DD" string without any timezone involved. */
export function addDaysIso(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T12:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10)
}

/** A rail-shaped day for any date, used when the picked date is outside the rail. */
export function railDayForIso(iso: string, today: string): RailDay {
  const d = new Date(`${iso}T12:00:00Z`)
  const index = Math.round(
    (d.getTime() - Date.parse(`${today}T12:00:00Z`)) / DAY_MS
  )
  const dow = DOW[d.getUTCDay()]!
  return {
    index,
    iso,
    dow,
    num: String(d.getUTCDate()),
    longLabel: `${dow}, ${MONTH[d.getUTCMonth()]} ${d.getUTCDate()}`,
  }
}
