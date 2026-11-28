/** Preview/gallery fixture only. Public venue browsing uses the API. Removed from checkout in Task 11. */
export function buildConfirmationHref(args: {
  slug: string
  date: string
  slots: string[]
}): string {
  const params = new URLSearchParams()
  params.set("venue", args.slug)
  params.set("date", args.date)
  for (const slot of args.slots) params.append("slot", slot)
  return `/bookings/confirmed?${params.toString()}`
}

export type ConfirmedSlot = { court: number; hour: number }

export type BookingConfirmation =
  | { ok: true; slug: string; date: string; slots: ConfirmedSlot[] }
  | { ok: false }

/** Highest 0-based court index; a test asserts it matches SAMPLE_COURTS. */
const MAX_COURT = 5
const MIN_HOUR = 6
const MAX_HOUR = 23

function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split("-").map(Number) as [number, number, number]
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function parseBookingConfirmation(
  params: URLSearchParams,
  venueSlugs: string[]
): BookingConfirmation {
  const slug = params.get("venue")
  const date = params.get("date")
  if (!slug || !venueSlugs.includes(slug)) return { ok: false }
  if (!date || !isRealDate(date)) return { ok: false }
  const raw = params.getAll("slot")
  if (raw.length === 0) return { ok: false }
  const seen = new Map<string, ConfirmedSlot>()
  for (const entry of raw) {
    const m = /^(\d+)\|(\d+)$/.exec(entry)
    if (!m) return { ok: false }
    const court = Number(m[1])
    const hour = Number(m[2])
    if (court > MAX_COURT || hour < MIN_HOUR || hour > MAX_HOUR) return { ok: false }
    seen.set(`${court}|${hour}`, { court, hour })
  }
  const slots = [...seen.values()].sort((a, b) => a.court - b.court || a.hour - b.hour)
  return { ok: true, slug, date, slots }
}

export type ConfirmedBlock = { court: number; startHour: number; endHour: number }

/** Merge sorted slots into contiguous blocks per court. endHour is exclusive. */
export function groupBlocks(slots: ConfirmedSlot[]): ConfirmedBlock[] {
  const blocks: ConfirmedBlock[] = []
  for (const s of slots) {
    const last = blocks[blocks.length - 1]
    if (last && last.court === s.court && last.endHour === s.hour) last.endHour = s.hour + 1
    else blocks.push({ court: s.court, startHour: s.hour, endHour: s.hour + 1 })
  }
  return blocks
}
