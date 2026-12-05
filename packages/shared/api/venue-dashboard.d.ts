import type { CourtStatus } from "./courts"
import type { ReservationStatus } from "./reservations"

export type VenueDashboardKpis = {
  /** Sum of CONFIRMED items starting on this local day, 2-decimal string. */
  revenue: string
  /** Percent change vs the same weekday last week; null when that day had no revenue. */
  revenueDeltaPercent: number | null
  bookings: { total: number; confirmed: number; notYetPaid: number }
  courtHoursBooked: number
  courtHoursOpen: number
  /** 0 to 100, or null when the venue is closed that day. */
  utilization: number | null
  paymentsToVerify: { count: number; oldestWaitingMinutes: number | null }
}

export type VenueDashboardBlock = {
  reference: string
  status: ReservationStatus
  /** ISO instants. Format in `timezone`, not the browser's. */
  start: string
  end: string
  playerName: string | null
}

export type VenueDashboardCourt = {
  courtId: string
  name: string
  status: CourtStatus
  blocks: VenueDashboardBlock[]
  cancelledBlocks?: VenueDashboardBlock[]
}

export type VenueDashboardResponse = {
  /** Venue-local date, YYYY-MM-DD. */
  date: string
  /** IANA zone, e.g. "Asia/Manila". */
  timezone: string
  /** Opening window that weekday in venue-local minutes from midnight; null when closed. */
  openWindow: { startMinute: number; endMinute: number } | null
  kpis: VenueDashboardKpis
  courts: VenueDashboardCourt[]
  /** Seven venue-local days ending on `date`, oldest first. */
  revenueByDay: { date: string; revenue: string }[]
}

export type VenuePulseDay = {
  /** Day of the month, starting at 1. */
  day: number
  /** Cumulative confirmed revenue through this day, 2-decimal string. */
  revenue: string
  /** Same for last month; null once last month has no such day. */
  previousRevenue: string | null
}

/** Month to date, in the venue's time zone. Revenue means CONFIRMED bookings by play date. */
export type VenuePulseResponse = {
  /** Venue-local today, YYYY-MM-DD. */
  date: string
  /** IANA zone, e.g. "Asia/Manila". */
  timezone: string
  /** Confirmed revenue from the 1st through today, 2-decimal string. */
  revenue: string
  /** Confirmed revenue last month over the same number of days. */
  previousRevenue: string
  /** Percent change with one decimal; null when last month's period had no revenue. */
  deltaPercent: number | null
  /** Days of this month so far, including today. */
  elapsedDays: number
  /** Days of last month compared; fewer than `elapsedDays` when last month was shorter. */
  previousElapsedDays: number
  /** One entry per elapsed day, oldest first. */
  daily: VenuePulseDay[]
  /** Reserved or payment-in-review bookings this month that are not revenue yet. */
  awaiting: { count: number; value: string }
}
