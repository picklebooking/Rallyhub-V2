import { z } from "zod"

const daySchema = z.iso.date()

/** Calendar-day arithmetic in the viewer's zone, preserving the input date. */
export function localDateIso(now: Date, offsetDays: number): string {
  const date = new Date(now)
  date.setDate(date.getDate() + offsetDays)
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

export function parseDayParam(value: unknown): string | undefined {
  const result = daySchema.safeParse(value)
  return result.success ? result.data : undefined
}

export function venueListHref(query: string, date: string): string {
  const params = new URLSearchParams()
  if (query.trim()) params.set("q", query.trim())
  params.set("date", date)
  return `/venues?${params}`
}

/** Keep the chosen day while the directory replaces its other query params. */
export function carryDayParam(
  params: URLSearchParams,
  value: unknown
): URLSearchParams {
  const next = new URLSearchParams(params)
  const date = parseDayParam(value)
  next.delete("date")
  if (date) next.set("date", date)
  return next
}

export function venueHref(slug: string, date?: string): string {
  const path = `/venues/${encodeURIComponent(slug)}`
  return date ? `${path}?${new URLSearchParams({ date })}` : path
}

export function bookableDate(
  requested: string | undefined,
  today: string,
  lastBookable: string
): string {
  const date = parseDayParam(requested)
  return date && date >= today && date <= lastBookable ? date : today
}
