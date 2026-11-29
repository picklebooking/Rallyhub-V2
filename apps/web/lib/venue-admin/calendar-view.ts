import type { VenueScheduleDay } from "@workspace/shared"

import { shiftDate } from "./dashboard-view.ts"

type OpenWindow = NonNullable<VenueScheduleDay["openWindow"]>

/** Monday of the week containing a YYYY-MM-DD date. */
function weekStart(date: string): string {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay() // 0 = Sunday
  return shiftDate(date, -((day + 6) % 7))
}

/** Seven days from Monday, plus the inclusive range for the API. */
function weekRange(date: string): { from: string; to: string; days: string[] } {
  const from = weekStart(date)
  const days = Array.from({ length: 7 }, (_, i) => shiftDate(from, i))
  return { from, to: days[6]!, days }
}

/**
 * One window wide enough for every open day, so all columns share a time axis.
 * Overnight windows are normalised to run past 24:00 first.
 */
function combinedWindow(
  days: readonly Pick<VenueScheduleDay, "openWindow">[]
): OpenWindow | null {
  const windows = days.flatMap((day) =>
    day.openWindow
      ? [
          {
            start: day.openWindow.startMinute,
            end:
              day.openWindow.endMinute <= day.openWindow.startMinute
                ? day.openWindow.endMinute + 1440
                : day.openWindow.endMinute,
          },
        ]
      : []
  )
  if (windows.length === 0) return null
  return {
    startMinute: Math.min(...windows.map((w) => w.start)),
    endMinute: Math.max(...windows.map((w) => w.end)),
  }
}

/** "23 Nov to 29 Nov" for the week heading. */
function weekLabel(from: string, to: string): string {
  const fmt = (date: string) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
    }).format(new Date(`${date}T00:00:00Z`))
  return `${fmt(from)} to ${fmt(to)}`
}

function dayHeading(date: string): { weekday: string; dayOfMonth: string } {
  const d = new Date(`${date}T00:00:00Z`)
  return {
    weekday: new Intl.DateTimeFormat("en-GB", {
      timeZone: "UTC",
      weekday: "short",
    }).format(d),
    dayOfMonth: String(d.getUTCDate()),
  }
}

export { combinedWindow, dayHeading, weekLabel, weekRange, weekStart }
