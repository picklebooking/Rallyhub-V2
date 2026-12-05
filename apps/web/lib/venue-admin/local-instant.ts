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
 * Resolves the offset at the resulting instant, so a DST change between the
 * guess and the answer is handled. Throws RangeError for an unknown zone.
 */
function localInstant(date: string, time: string, timeZone: string): string {
  const [year, month, day] = date.split("-").map(Number)
  const [hour, minute] = time.split(":").map(Number)
  const wall = Date.UTC(year!, month! - 1, day, hour, minute)
  let offset = offsetMinutes(new Date(wall), timeZone)
  const corrected = offsetMinutes(new Date(wall - offset * 60_000), timeZone)
  if (corrected !== offset) offset = corrected
  return `${date}T${time}:00${formatOffset(offset)}`
}

export { localInstant }
