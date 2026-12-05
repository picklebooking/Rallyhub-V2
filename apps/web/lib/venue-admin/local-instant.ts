const offsetFormats = new Map<string, Intl.DateTimeFormat>()

function offsetFormat(timeZone: string): Intl.DateTimeFormat {
  let format = offsetFormats.get(timeZone)
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "longOffset",
    })
    offsetFormats.set(timeZone, format)
  }
  return format
}

/** Offset of `timeZone` at an instant, in minutes east of UTC ("GMT+08:00" gives 480). */
function offsetMinutes(at: Date, timeZone: string): number {
  const name =
    offsetFormat(timeZone)
      .formatToParts(at)
      .find((part) => part.type === "timeZoneName")?.value ?? "GMT"
  const match = /^GMT(?:([+-])(\d{2}):(\d{2}))?$/.exec(name)
  if (!match || !match[1]) return 0
  const minutes = Number(match[2]) * 60 + Number(match[3])
  return match[1] === "-" ? -minutes : minutes
}

function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+"
  const abs = Math.abs(minutes)
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, "0")}:${String(abs % 60).padStart(2, "0")}`
}

/**
 * Venue-local wall time as an ISO string with the zone's offset, e.g.
 * ("2026-12-05", "19:30", "Asia/Manila") gives "2026-12-05T19:30:00+08:00".
 *
 * Returns null when that wall time does not exist in the zone (the hour
 * skipped when clocks spring forward), so a booking can never land on a
 * different hour than the one typed. When a wall time happens twice (clocks
 * fall back) the earlier instant is used. Throws RangeError for an unknown zone.
 */
function localInstant(
  date: string,
  time: string,
  timeZone: string
): string | null {
  const [year, month, day] = date.split("-").map(Number)
  const [hour, minute] = time.split(":").map(Number)
  const wall = Date.UTC(year!, month! - 1, day, hour, minute)
  const DAY_MS = 86_400_000
  // The offsets in force a day either side cover both sides of any transition.
  const candidates = new Set([
    offsetMinutes(new Date(wall - DAY_MS), timeZone),
    offsetMinutes(new Date(wall + DAY_MS), timeZone),
  ])
  const valid = [...candidates]
    .map((offset) => ({ offset, instant: wall - offset * 60_000 }))
    .filter(
      ({ offset, instant }) =>
        offsetMinutes(new Date(instant), timeZone) === offset
    )
    .sort((a, b) => a.instant - b.instant)
  const first = valid[0]
  return first ? `${date}T${time}:00${formatOffset(first.offset)}` : null
}

export { localInstant }
