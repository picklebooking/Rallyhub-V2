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
 * The date "Add booking" starts on. It stays inside what the manager is
 * looking at: the shown day, or for a week today when today is in it and the
 * anchor day otherwise. A date already past is left empty so a booking is not
 * created for a day that has gone. `today` is the venue-local date, or null
 * while it is unknown.
 */
function bookingPrefillDate(
  view: "day" | "week",
  date: string,
  range: { from: string; to: string },
  today: string | null
): string {
  if (today === null) return date
  if (view === "week" && today >= range.from && today <= range.to) return today
  return date >= today ? date : ""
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

export { bookingPrefillDate, combinedWindow, dayHeading, weekRange }
