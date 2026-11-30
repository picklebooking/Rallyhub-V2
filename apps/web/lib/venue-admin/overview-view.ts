import type {
  VenueDashboardBlock,
  VenueDashboardCourt,
  VenuePulseResponse,
} from "@workspace/shared"

import {
  blockPlacement,
  hourLabel,
  localMinutes,
  timelineColumns,
  type Timeline,
} from "./dashboard-view.ts"

type OpenWindow = { startMinute: number; endMinute: number } | null

/**
 * The next few hours of the opening window, in whole-hour columns. It starts at
 * the current hour, stays inside the open hours, and shows the last hours of the
 * day once the venue has closed. Null on a day with no opening hours.
 */
function activityTimeline(
  openWindow: OpenWindow,
  now: Date,
  timezone: string,
  span = 6
): Timeline | null {
  const day = timelineColumns(openWindow)
  if (!day) return null
  let nowMinutes = localMinutes(now, timezone)
  // On an overnight timeline, early-morning times belong to the next day.
  if (day.endHour * 60 > 1440 && nowMinutes < day.startHour * 60)
    nowMinutes += 1440
  let startHour = Math.max(day.startHour, Math.floor(nowMinutes / 60))
  if (startHour >= day.endHour)
    startHour = Math.max(day.startHour, day.endHour - span)
  const endHour = Math.min(day.endHour, startHour + span)
  return {
    startHour,
    endHour,
    labels: Array.from({ length: endHour - startHour }, (_, i) =>
      hourLabel(startHour + i)
    ),
  }
}

/**
 * Like `blockPlacement`, but fractions are relative to the visible window and
 * may fall just outside it (one hour either side). Rendering those lets blocks
 * slide in and out when the window moves on, instead of popping.
 */
function placeInWindow(
  block: Pick<VenueDashboardBlock, "start" | "end">,
  timezone: string,
  timeline: Timeline
): { left: number; width: number } | null {
  const span = timeline.endHour - timeline.startHour
  const wide: Timeline = {
    startHour: timeline.startHour - 1,
    endHour: timeline.endHour + 1,
    labels: [],
  }
  const place = blockPlacement(block, timezone, wide)
  if (!place) return null
  return {
    left: (place.left * (span + 2) - 1) / span,
    width: (place.width * (span + 2)) / span,
  }
}

type UpcomingBlock = VenueDashboardBlock & {
  courtId: string
  courtName: string
}

/** Blocks inside the window that have not ended yet, soonest first. */
function upcomingBlocks(
  courts: readonly VenueDashboardCourt[],
  timeline: Timeline,
  timezone: string,
  now: Date,
  limit = 8
): UpcomingBlock[] {
  return courts
    .flatMap((court) =>
      court.blocks.map((block) => ({
        ...block,
        courtId: court.courtId,
        courtName: court.name,
      }))
    )
    .filter(
      (block) =>
        Date.parse(block.end) > now.getTime() &&
        blockPlacement(block, timezone, timeline) !== null
    )
    .sort(
      (a, b) =>
        Date.parse(a.start) - Date.parse(b.start) ||
        a.courtName.localeCompare(b.courtName)
    )
    .slice(0, limit)
}

type Severity = "normal" | "warn" | "critical"

/** How long a payment proof has waited: calm under an hour, urgent after two. */
function waitSeverity(minutes: number): Severity {
  if (minutes >= 120) return "critical"
  if (minutes >= 60) return "warn"
  return "normal"
}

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

/** "2 PM" or "12 AM" for a whole hour, wrapping past midnight. */
function hourText(hour: number): string {
  const h = ((hour % 24) + 24) % 24
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`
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

type Entry<T> = { key: string; item: T; leaving: boolean; fresh: boolean }

/**
 * Keeps removed items around, flagged as leaving and in their old position, so
 * they can animate out. New items are flagged fresh only when `animate` is set
 * (never for the first render, so a page load does not play an entrance).
 */
function mergeEntries<T>(
  previous: readonly Entry<T>[],
  items: readonly T[],
  getKey: (item: T) => string,
  animate: boolean
): Entry<T>[] {
  const before = new Map(previous.map((entry) => [entry.key, entry]))
  const result: Entry<T>[] = items.map((item) => {
    const key = getKey(item)
    const existing = before.get(key)
    return {
      key,
      item,
      leaving: false,
      fresh: existing ? existing.fresh && !existing.leaving : animate,
    }
  })
  const present = new Set(result.map((entry) => entry.key))
  let anchor = -1
  for (const entry of previous) {
    if (present.has(entry.key)) {
      anchor = result.findIndex((r) => r.key === entry.key)
      continue
    }
    result.splice(anchor + 1, 0, { ...entry, leaving: true, fresh: false })
    anchor += 1
  }
  return result
}

export {
  activityTimeline,
  deltaView,
  hourText,
  mergeEntries,
  placeInWindow,
  pulsePeriods,
  pulseSeries,
  upcomingBlocks,
  waitSeverity,
}
export type { DeltaKind, Entry, PulsePoint, Severity, UpcomingBlock }
