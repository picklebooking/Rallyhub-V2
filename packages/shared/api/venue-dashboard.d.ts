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
