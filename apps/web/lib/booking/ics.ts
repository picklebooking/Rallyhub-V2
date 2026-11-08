export type IcsEvent = {
  title: string
  location: string
  /** YYYY-MM-DD */
  date: string
  startHour: number
  /** Exclusive end hour; 24 rolls to the next day. */
  endHour: number
}

function esc(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n")
}

function stamp(date: string, hour: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number]
  const dt = new Date(Date.UTC(y, m - 1, d + Math.floor(hour / 24)))
  const p = (n: number, l = 2) => String(n).padStart(l, "0")
  return `${p(dt.getUTCFullYear(), 4)}${p(dt.getUTCMonth() + 1)}${p(dt.getUTCDate())}T${p(hour % 24)}0000`
}

export function buildIcs(args: { events: IcsEvent[]; uidSeed: string }): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RallyHub//Booking//EN", "CALSCALE:GREGORIAN"]
  args.events.forEach((e, i) => {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${args.uidSeed}-${i}@rallyhub`,
      `DTSTAMP:${stamp(e.date, 0)}Z`,
      `DTSTART;TZID=Asia/Manila:${stamp(e.date, e.startHour)}`,
      `DTEND;TZID=Asia/Manila:${stamp(e.date, e.endHour)}`,
      `SUMMARY:${esc(e.title)}`,
      `LOCATION:${esc(e.location)}`,
      "END:VEVENT"
    )
  })
  lines.push("END:VCALENDAR")
  return lines.join("\r\n") + "\r\n"
}
