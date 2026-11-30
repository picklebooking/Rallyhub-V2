import type { VenuePulseResponse } from "@workspace/shared"

type DeltaKind = "up" | "down" | "flat" | "none"

function deltaView(percent: number | null): { kind: DeltaKind; text: string } {
  if (percent === null) return { kind: "none", text: "No comparison yet" }
  const size = Math.abs(percent)
  if (size < 1) return { kind: "flat", text: "0%" }
  const text = Number.isInteger(size) ? String(size) : size.toFixed(1)
  return percent > 0
    ? { kind: "up", text: `+${text}%` }
    : { kind: "down", text: `−${text}%` }
}

type PulsePoint = { day: number; thisMonth: number; lastMonth: number | null }

function pulseSeries(pulse: Pick<VenuePulseResponse, "daily">): PulsePoint[] {
  return pulse.daily.map((entry) => ({
    day: entry.day,
    thisMonth: Number(entry.revenue),
    lastMonth:
      entry.previousRevenue === null ? null : Number(entry.previousRevenue),
  }))
}

function monthParts(date: string): { year: number; month: number } {
  const [year = 0, month = 1] = date.split("-").map(Number)
  return { year, month }
}

function monthName(year: number, month: number, style: "long" | "short") {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: style,
  }).format(new Date(Date.UTC(year, month - 1, 1)))
}

/** Names for the two periods the pulse compares, e.g. "Nov 1–30" and "Oct 1–30". */
function pulsePeriods(
  pulse: Pick<
    VenuePulseResponse,
    "date" | "elapsedDays" | "previousElapsedDays"
  >
): {
  thisMonth: string
  lastMonth: string
  thisRange: string
  lastRange: string
} {
  const now = monthParts(pulse.date)
  const last =
    now.month === 1
      ? { year: now.year - 1, month: 12 }
      : { year: now.year, month: now.month - 1 }
  return {
    thisMonth: monthName(now.year, now.month, "long"),
    lastMonth: monthName(last.year, last.month, "long"),
    thisRange: `${monthName(now.year, now.month, "short")} 1\u2013${pulse.elapsedDays}`,
    lastRange: `${monthName(last.year, last.month, "short")} 1\u2013${pulse.previousElapsedDays}`,
  }
}

export { deltaView, pulsePeriods, pulseSeries }
export type { DeltaKind, PulsePoint }
