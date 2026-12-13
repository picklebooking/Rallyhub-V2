import type { CourtPlacement } from "./courts"
import type { CourtSetting } from "./venues"

export type SlotState =
  | "available"
  | "booked"
  | "held"
  | "closed"
  | "past"
  | "openplay"
export type PublicCourt = {
  id: string
  name: string
  status: "ACTIVE" | "MAINTENANCE" | "INACTIVE"
  placement: CourtPlacement | null
  isPremium: boolean
}
export type PublicVenue = {
  id: string
  slug: string
  name: string
  address: string | null
  city: string | null
  coverImage: string | null
  logo: string | null
  description: string | null
  courtSetting: CourtSetting | null
  amenities: string[]
  latitude: number | null
  longitude: number | null
  facebookUrl: string | null
  instagramUrl: string | null
  phone: string | null
  email: string | null
  timezone: string
  hourlyRate: string | null
  eveningRate: string | null
  eveningStartsAtMinute: number
  bookingReady: boolean
  courtCount: number
  minDurationHours: number
  maxDurationHours: number
  horizonDays: number
}
export type TodayAvailabilitySummary = {
  openSlotCount: number
  starts: string[]
}
export type PublicVenueListItem = PublicVenue & {
  todayAvailability: TodayAvailabilitySummary
}
export type ListPublicVenuesResponse = { venues: PublicVenueListItem[] }
export type PublicVenueResponse = PublicVenue & {
  courts: PublicCourt[]
  /** False while the venue has paused online bookings. */
  acceptingBookings: boolean
  /** Permanent public cover URL; null when only a signed display URL exists. */
  shareImage: string | null
}
export type AvailabilitySlot = {
  start: string
  startMinute: number
  state: SlotState
  price: string | null
} // start = ISO instant with the venue offset; startMinute = minute of the venue-local date (can be >= 1440 for a window that crosses midnight)
export type CourtAvailability = {
  courtId: string
  name: string
  slots: AvailabilitySlot[]
}
export type VenueAvailabilityResponse = {
  venueId: string
  slug: string
  date: string // YYYY-MM-DD, venue-local
  timezone: string
  bookingReady: boolean
  courts: CourtAvailability[]
}
