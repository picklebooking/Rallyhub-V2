import type {
  ReservationStatus,
  VenueDashboardBlock,
  VenueDashboardCourt,
  VenueDashboardResponse,
} from "@workspace/shared"

type OpenWindow = NonNullable<VenueDashboardResponse["openWindow"]>
type Timeline = { startHour: number; endHour: number; labels: string[] }
type BlockStyleKey = "confirmed" | "submitted" | "unpaid"

function hourLabel(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24
  const suffix = h < 12 ? "a" : "p"
  const hour = h % 12 === 0 ? 12 : h % 12
  return `${hour}${suffix}`
}

/**
 * Whole-hour columns that cover the opening window; null when closed. A window
 * that closes at or before it opens runs past midnight, so its end is shifted
 * a day (hours past 24 wrap in the labels).
 */
function timelineColumns(openWindow: OpenWindow | null): Timeline | null {
  if (!openWindow) return null
  const startMinute = openWindow.startMinute
  const endMinute =
    openWindow.endMinute <= startMinute
      ? openWindow.endMinute + 1440
      : openWindow.endMinute
  if (endMinute === startMinute) return null
  const startHour = Math.floor(startMinute / 60)
  const endHour = Math.ceil(endMinute / 60)
  return {
    startHour,
    endHour,
    labels: Array.from({ length: endHour - startHour }, (_, i) =>
      hourLabel(startHour + i)
    ),
  }
}

/** Minutes since local midnight for an instant, read in the venue's zone. */
function localMinutes(iso: string | Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(typeof iso === "string" ? new Date(iso) : iso)
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0)
  return get("hour") * 60 + get("minute")
}

/**
 * Where a block sits on the timeline as fractions of the window (0 to 1),
 * clipped to the window. Null when it falls entirely outside.
 */
function blockPlacement(
  block: Pick<VenueDashboardBlock, "start" | "end">,
  timezone: string,
  timeline: Timeline
): { left: number; width: number } | null {
  const windowStart = timeline.startHour * 60
  const windowEnd = timeline.endHour * 60
  let start = localMinutes(block.start, timezone)
  // On an overnight timeline, early-morning times belong to the next day.
  if (windowEnd > 1440 && start < windowStart) start += 1440
  let end = localMinutes(block.end, timezone)
  if (windowEnd > 1440 && end < windowStart) end += 1440
  // A block that ends at or past local midnight reads as an earlier time.
  if (end <= start) end += 24 * 60
  const from = Math.max(start, windowStart)
  const to = Math.min(end, windowEnd)
  if (to <= from) return null
  const span = windowEnd - windowStart
  return { left: (from - windowStart) / span, width: (to - from) / span }
}

/** Fraction of the window that has elapsed at `now`; null outside the window. */
function nowFraction(
  now: Date,
  timezone: string,
  timeline: Timeline
): number | null {
  const windowStart = timeline.startHour * 60
  const windowEnd = timeline.endHour * 60
  let minutes = localMinutes(now, timezone)
  if (windowEnd > 1440 && minutes < windowStart) minutes += 1440
  if (minutes < windowStart || minutes > windowEnd) return null
  return (minutes - windowStart) / (windowEnd - windowStart)
}

type UpNextItem = VenueDashboardBlock & { courtId: string; courtName: string }

/** Soonest blocks that have not ended yet, across all courts. */
function upNext(
  courts: readonly VenueDashboardCourt[],
  now: Date,
  limit = 5
): UpNextItem[] {
  return courts
    .flatMap((court) =>
      court.blocks.map((block) => ({
        ...block,
        courtId: court.courtId,
        courtName: court.name,
      }))
    )
    .filter((block) => Date.parse(block.end) > now.getTime())
    .sort(
      (a, b) =>
        Date.parse(a.start) - Date.parse(b.start) ||
        a.courtName.localeCompare(b.courtName)
    )
    .slice(0, limit)
}

function blockStyleKey(status: ReservationStatus): BlockStyleKey | null {
  if (status === "CONFIRMED") return "confirmed"
  if (status === "PAYMENT_SUBMITTED") return "submitted"
  if (status === "AWAITING_PAYMENT") return "unpaid"
  return null
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const

/** Bars scale to the busiest day; an all-zero week stays flat, never NaN. */
function revenueBars(
  revenueByDay: VenueDashboardResponse["revenueByDay"],
  selectedDate: string
): { date: string; label: string; revenue: string; heightPct: number; isSelected: boolean }[] {
  const amounts = revenueByDay.map((day) => Number(day.revenue))
  const max = Math.max(0, ...amounts)
  return revenueByDay.map((day, i) => {
    const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay()
    const isSelected = day.date === selectedDate
    return {
      date: day.date,
      label: isSelected ? "Today" : WEEKDAYS[weekday]!,
      revenue: day.revenue,
      heightPct: max > 0 ? Math.round(((amounts[i] ?? 0) / max) * 100) : 0,
      isSelected,
    }
  })
}

/** Compact money for bar tops: 14200 becomes "14.2k", under 1000 stays whole. */
function compactAmount(value: string): string {
  const n = Number(value)
  if (!Number.isFinite(n)) return ""
  if (n >= 1000) return `${(Math.round(n / 100) / 10).toString()}k`
  return String(Math.round(n))
}

/** "1h 20m" style wait, or "42 min". */
function formatWait(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/** Shift a YYYY-MM-DD date by whole days, staying calendar-correct. */
function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Venue-local calendar date for an instant, as YYYY-MM-DD. */
function localDate(now: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

/** "3:20 PM" in the venue's zone. */
function formatClock(iso: string | Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(typeof iso === "string" ? new Date(iso) : iso)
}

/** "6:00 PM to 8:00 PM" in the venue's zone. */
function formatRange(start: string, end: string, timezone: string): string {
  return `${formatClock(start, timezone)} to ${formatClock(end, timezone)}`
}

/** "Sunday, 29 November" for a YYYY-MM-DD venue date. */
function formatLongDate(date: string): string {
  const day = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
  }).format(new Date(`${date}T00:00:00Z`))
  return `${weekdayName(date)}, ${day}`
}

function weekdayName(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
  }).format(new Date(`${date}T00:00:00Z`))
}

export {
  formatClock,
  formatLongDate,
  formatRange,
  weekdayName,
  blockPlacement,
  blockStyleKey,
  compactAmount,
  formatWait,
  hourLabel,
  localDate,
  localMinutes,
  nowFraction,
  revenueBars,
  shiftDate,
  timelineColumns,
  upNext,
}
export type { BlockStyleKey, Timeline, UpNextItem }
