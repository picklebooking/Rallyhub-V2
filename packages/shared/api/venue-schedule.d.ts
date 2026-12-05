import type { VenueDashboardCourt } from "./venue-dashboard"
import type { VenueClosure } from "./venue-closures"

export type VenueScheduleQuery = {
  includeCancelled?: boolean
  /** Inclusive venue-local calendar date, YYYY-MM-DD. */
  from: string
  /** Inclusive venue-local calendar date, YYYY-MM-DD; at most 14 days from `from`. */
  to: string
}

export type VenueScheduleDay = {
  date: string
  openWindow: { startMinute: number; endMinute: number } | null
  courts: VenueDashboardCourt[]
  closures: VenueClosure[]
}

export type VenueScheduleResponse = {
  timezone: string
  days: VenueScheduleDay[]
}
