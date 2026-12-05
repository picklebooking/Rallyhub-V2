const timeFormats = new Map<string, Intl.DateTimeFormat>()
const zoneFormats = new Map<string, Intl.DateTimeFormat>()
const offsetFormats = new Map<string, Intl.DateTimeFormat>()

function cached(
  cache: Map<string, Intl.DateTimeFormat>,
  timeZone: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  let format = cache.get(timeZone)
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", { ...options, timeZone })
    cache.set(timeZone, format)
  }
  return format
}

function zoneName(date: Date, timeZone: string): string {
  return (
    cached(zoneFormats, timeZone, { timeZoneName: "short" })
      .formatToParts(date)
      .find((part) => part.type === "timeZoneName")?.value ?? ""
  )
}

function offsetOf(date: Date, timeZone: string): string {
  return (
    cached(offsetFormats, timeZone, { timeZoneName: "longOffset" })
      .formatToParts(date)
      .find((part) => part.type === "timeZoneName")?.value ?? ""
  )
}

/**
 * Start time of a game in the venue's zone, e.g. "7:00 PM". `zone` is the
 * venue's short zone name ("GMT+8") only when the viewer's zone is on a
 * different offset at that moment; pass `viewerTimeZone: null` (server
 * render, unknown zone) to leave it out. Never throws: an invalid ISO string
 * gives an empty time, an invalid zone falls back to UTC.
 */
export function formatGameTime(
  startsAtIso: string,
  venueTimeZone: string,
  viewerTimeZone: string | null
): { time: string; zone: string | null } {
  const start = new Date(startsAtIso)
  if (Number.isNaN(start.getTime())) return { time: "", zone: null }
  let zone = venueTimeZone
  try {
    cached(timeFormats, zone, { hour: "numeric", minute: "2-digit" })
  } catch {
    zone = "UTC"
  }
  const time = cached(timeFormats, zone, {
    hour: "numeric",
    minute: "2-digit",
  }).format(start)
  if (!viewerTimeZone) return { time, zone: null }
  try {
    if (offsetOf(start, viewerTimeZone) === offsetOf(start, zone)) {
      return { time, zone: null }
    }
  } catch {
    return { time, zone: null }
  }
  return { time, zone: zoneName(start, zone) }
}
