import type {
  VenueClosure,
  VenueDashboardBlock,
  VenueScheduleResponse,
} from "@workspace/shared"

import { REASON_LABEL } from "@/lib/validations/venue-closure"
import { cancelledEvents } from "@/lib/venue-admin/calendar-cancelled"
import { combinedWindow, dayHeading } from "@/lib/venue-admin/calendar-view"
import {
  blockPlacement,
  localDate,
  nowFraction,
  timelineColumns,
  type Timeline,
} from "@/lib/venue-admin/dashboard-view"

type CalendarView = "day" | "week"
/** pl paid, op awaiting payment, in awaiting proof, un closure, ca cancelled. */
type EventTone = "pl" | "op" | "in" | "un" | "ca"

type GridEvent = {
  key: string
  /** Fractions (0 to 1) of the timeline height. */
  top: number
  span: number
  tone: EventTone
  title: string
  detail: string
}

type GridColumn = {
  key: string
  title: string
  subtitle: string
  isToday: boolean
  closed: boolean
  events: GridEvent[]
  /** Fraction of the timeline that has elapsed, when this column is today. */
  now: number | null
}

type CalendarModel = {
  timeline: Timeline
  columns: GridColumn[]
}

const DATE_PARAM = /^\d{4}-\d{2}-\d{2}$/

function parseView(value: string | null): CalendarView {
  return value === "week" ? "week" : "day"
}

function parseDate(value: string | null): string | null {
  return value && DATE_PARAM.test(value) ? value : null
}

/** "6 AM" label for an hour on the timeline; hours past 24 wrap. */
function hourText(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24
  return `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? "AM" : "PM"}`
}

function clock(
  iso: string,
  timezone: string
): { time: string; meridiem: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(iso))
  const get = (type: string): string =>
    parts.find((p) => p.type === type)?.value ?? ""
  return { time: `${get("hour")}:${get("minute")}`, meridiem: get("dayPeriod") }
}

/** "7:00 – 8:00 AM", or "11:00 AM – 12:00 PM" when the meridiem changes. */
function compactRange(start: string, end: string, timezone: string): string {
  const from = clock(start, timezone)
  const to = clock(end, timezone)
  return from.meridiem === to.meridiem
    ? `${from.time} – ${to.time} ${to.meridiem}`
    : `${from.time} ${from.meridiem} – ${to.time} ${to.meridiem}`
}

function longDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00Z`))
}

/** "Nov 30 – Dec 6, 2026". */
function weekText(from: string, to: string): string {
  const fmt = (date: string, year: boolean): string =>
    new Intl.DateTimeFormat("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
      ...(year ? { year: "numeric" } : {}),
    }).format(new Date(`${date}T00:00:00Z`))
  return `${fmt(from, false)} – ${fmt(to, true)}`
}

function shortDate(date: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00Z`))
}

const BLOCK_TONE: Record<VenueDashboardBlock["status"], EventTone | null> = {
  CONFIRMED: "pl",
  PAYMENT_SUBMITTED: "in",
  AWAITING_PAYMENT: "op",
  CANCELLED: null,
  EXPIRED: null,
}

const BLOCK_LABEL: Record<VenueDashboardBlock["status"], string> = {
  CONFIRMED: "Paid",
  PAYMENT_SUBMITTED: "Awaiting proof",
  AWAITING_PAYMENT: "Awaiting payment",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
}

function appliesToCourt(closure: VenueClosure, courtId: string): boolean {
  return closure.scope === "VENUE" || closure.courtIds.includes(courtId)
}

function closureEvent(
  closure: VenueClosure,
  timeline: Timeline,
  timezone: string
): GridEvent | null {
  const place = blockPlacement(
    { start: closure.startsAt, end: closure.endsAt },
    timezone,
    timeline
  )
  if (!place) return null
  const target = closure.scope === "VENUE" ? "Venue closed" : "Court closed"
  return {
    key: `closure-${closure.id}`,
    top: place.left,
    span: place.width,
    tone: "un",
    title: closure.note?.trim() || REASON_LABEL[closure.reason],
    detail: closure.allDay
      ? `All day · ${target}`
      : `${compactRange(closure.startsAt, closure.endsAt, timezone)} · ${target}`,
  }
}

function blockEvents(
  blocks: readonly VenueDashboardBlock[],
  timeline: Timeline,
  timezone: string,
  now: Date | null
): GridEvent[] {
  return blocks.flatMap((block) => {
    const tone = BLOCK_TONE[block.status]
    const place = blockPlacement(block, timezone, timeline)
    if (!tone || !place) return []
    const live =
      block.status === "CONFIRMED" &&
      now !== null &&
      now >= new Date(block.start) &&
      now < new Date(block.end)
    return [
      {
        key: `${block.reference}-${block.start}`,
        top: place.left,
        span: place.width,
        tone,
        title: block.playerName ?? "Player",
        detail: `${compactRange(block.start, block.end, timezone)} · ${
          live ? "In progress" : BLOCK_LABEL[block.status]
        }`,
      },
    ]
  })
}

/** The timeline a view needs: one day's window, or one wide enough for the week. */
function viewTimeline(
  data: VenueScheduleResponse,
  view: CalendarView
): Timeline | null {
  return timelineColumns(
    view === "day"
      ? (data.days[0]?.openWindow ?? null)
      : combinedWindow(data.days)
  )
}

/** Day view: a column per court. Week view: a column per day for one court. */
function buildCalendarModel(
  data: VenueScheduleResponse,
  view: CalendarView,
  courtId: string | undefined,
  now: Date | null
): CalendarModel | null {
  const timeline = viewTimeline(data, view)
  if (!timeline) return null
  const today = now ? localDate(now, data.timezone) : null
  const nowAt = (date: string): number | null =>
    now && date === today ? nowFraction(now, data.timezone, timeline) : null

  if (view === "day") {
    const day = data.days[0]
    if (!day) return null
    return {
      timeline,
      columns: day.courts.map((court) => ({
        key: court.courtId,
        title: court.name,
        subtitle: court.status === "ACTIVE" ? "Available" : "Unavailable",
        isToday: false,
        closed: false,
        now: nowAt(day.date),
        events: [
          ...cancelledEvents(
            court.cancelledBlocks,
            timeline,
            data.timezone,
            compactRange
          ),
          ...blockEvents(court.blocks, timeline, data.timezone, now),
          ...day.closures
            .filter((c) => appliesToCourt(c, court.courtId))
            .flatMap((c) => closureEvent(c, timeline, data.timezone) ?? []),
        ],
      })),
    }
  }

  return {
    timeline,
    columns: data.days.map((day) => {
      const court = day.courts.find((c) => c.courtId === courtId)
      const closed = day.openWindow === null
      return {
        key: day.date,
        title: dayHeading(day.date).weekday,
        subtitle: shortDate(day.date),
        isToday: day.date === today,
        closed,
        now: closed ? null : nowAt(day.date),
        events: closed
          ? []
          : [
              ...cancelledEvents(
                court?.cancelledBlocks,
                timeline,
                data.timezone,
                compactRange
              ),
              ...blockEvents(court?.blocks ?? [], timeline, data.timezone, now),
              ...day.closures
                .filter(
                  (c) => courtId !== undefined && appliesToCourt(c, courtId)
                )
                .flatMap((c) => closureEvent(c, timeline, data.timezone) ?? []),
            ],
      }
    }),
  }
}

export {
  buildCalendarModel,
  compactRange,
  hourText,
  longDate,
  parseDate,
  parseView,
  shortDate,
  viewTimeline,
  weekText,
}
export type { CalendarModel, CalendarView, EventTone, GridColumn, GridEvent }
