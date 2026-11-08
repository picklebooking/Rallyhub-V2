export type IcsEvent = {
  title: string
  location: string
  /** YYYY-MM-DD, Asia/Manila */
  date: string
  /** Manila hour, 0-23 */
  startHour: number
  /** Exclusive Manila end hour; 24 rolls to the next day. */
  endHour: number
}

const MANILA_UTC_OFFSET_HOURS = 8

function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n")
}

const p = (n: number, l = 2) => String(n).padStart(l, "0")

function fmtUtc(dt: Date): string {
  return `${p(dt.getUTCFullYear(), 4)}${p(dt.getUTCMonth() + 1)}${p(dt.getUTCDate())}T${p(dt.getUTCHours())}${p(dt.getUTCMinutes())}${p(dt.getUTCSeconds())}Z`
}

/** Manila has no DST, so a Manila wall-clock hour is always UTC+8. */
function manilaToUtc(date: string, hour: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number]
  return fmtUtc(new Date(Date.UTC(y, m - 1, d, hour - MANILA_UTC_OFFSET_HOURS)))
}

/** RFC 5545 folding: lines over 75 octets continue after CRLF + one space. */
function fold(line: string): string {
  const enc = new TextEncoder()
  if (enc.encode(line).length <= 75) return line
  const parts: string[] = []
  let cur = ""
  let curLen = 0
  let limit = 75
  for (const ch of line) {
    const len = enc.encode(ch).length
    if (curLen + len > limit) {
      parts.push(cur)
      cur = ""
      curLen = 0
      limit = 74
    }
    cur += ch
    curLen += len
  }
  parts.push(cur)
  return parts.join("\r\n ")
}

export function buildIcs(args: { events: IcsEvent[]; uidSeed: string; now: Date }): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RallyHub//Booking//EN", "CALSCALE:GREGORIAN"]
  const dtstamp = fmtUtc(args.now)
  args.events.forEach((e, i) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${args.uidSeed}-${i}@rallyhub`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${manilaToUtc(e.date, e.startHour)}`,
      `DTEND:${manilaToUtc(e.date, e.endHour)}`,
      `SUMMARY:${esc(e.title)}`,
      `LOCATION:${esc(e.location)}`,
      "END:VEVENT"
    )
  })
  lines.push("END:VCALENDAR")
  return lines.map(fold).join("\r\n") + "\r\n"
}
