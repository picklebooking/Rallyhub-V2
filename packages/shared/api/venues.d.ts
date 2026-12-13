export type VenueStatus = "PENDING" | "ACTIVE" | "SUSPENDED" | "INACTIVE"
export type VenuePaymentMode = "MANUAL_QR" | "PAYMONGO"
export type CourtSetting = "INDOOR" | "OUTDOOR" | "BOTH"
export type Weekday =
  | "MONDAY"
  | "TUESDAY"
  | "WEDNESDAY"
  | "THURSDAY"
  | "FRIDAY"
  | "SATURDAY"
  | "SUNDAY"

export type VenueResponse = {
  /** ISO instant while online bookings are paused; otherwise null. */
  bookingsPausedAt: string | null
  id: string
  tenantId: string
  name: string
  slug: string
  status: VenueStatus
  address: string | null
  city: string | null
  state: string | null
  zipCode: string | null
  country: string
  timezone: string
  phone: string | null
  email: string | null
  website: string | null
  logo: string | null
  coverImage: string | null
  description: string | null
  courtSetting: CourtSetting | null
  amenities: string[]
  latitude: number | null
  longitude: number | null
  facebookUrl: string | null
  instagramUrl: string | null
  termsAcceptedAt: string | null
  termsVersion: string | null
  createdAt: string
  updatedAt: string
}

export type CreateVenueRequest = {
  name: string
  slug: string
  address?: string | null
  city?: string
  state?: string
  zipCode?: string
  country?: string
  timezone?: string
  phone?: string
  email?: string | null
  website?: string
  logo?: string | null
  coverImage?: string | null
  description?: string | null
  courtSetting?: CourtSetting
  amenities?: string[]
  latitude?: number
  longitude?: number
  facebookUrl?: string
  instagramUrl?: string
}

export type UpdateVenueRequest = {
  name?: string
  slug?: string
  status?: VenueStatus
  address?: string | null
  city?: string
  state?: string
  zipCode?: string
  country?: string
  timezone?: string
  phone?: string
  email?: string | null
  website?: string
  logo?: string
  coverImage?: string
  description?: string | null
  courtSetting?: CourtSetting | null
  amenities?: string[]
  latitude?: number | null
  longitude?: number | null
  facebookUrl?: string | null
  instagramUrl?: string | null
}

export type GetAllVenuesResponse = {
  venues: VenueResponse[]
}

export type VenueBySlugResponse = {
  id: string
  tenantId: string
  slug: string
  name: string
  status: VenueStatus
}

export type BookingStartAlignment = "HOUR" | "HALF_HOUR"
export type DayHours = {
  opensAt: string
  closesAt: string
  /** A 24-hour opening window; starts must still follow the booking grid. */
  isOpen24Hours?: boolean
}
export type WeeklyHours = {
  monday: DayHours | null
  tuesday: DayHours | null
  wednesday: DayHours | null
  thursday: DayHours | null
  friday: DayHours | null
  saturday: DayHours | null
  sunday: DayHours | null
}
export type PutVenueBookingSettingsRequest = {
  minDurationHours: number
  maxDurationHours: number
  horizonDays: number
  /** Staff-only flexibility. Online starts always follow the opening-time grid. */
  startAlignment: BookingStartAlignment
  weeklyHours: WeeklyHours
}
export type VenueBookingSettingsResponse = PutVenueBookingSettingsRequest & {
  venueId: string
  timezone: string
  isDefault: boolean
}

export type PutVenuePaymentSettingsRequest = {
  hourlyRate: string
  eveningRate?: string | null
  eveningStartsAtMinute?: number
}
export type VenuePaymentSettingsResponse = {
  venueId: string
  hourlyRate: string | null
  eveningRate: string | null
  eveningStartsAtMinute: number
  paymentMode: VenuePaymentMode
  hasQr: boolean
  qrUrl: string | null
}

export type VenueCloseCheck = {
  paused: boolean
  /** Bookings and games that have not ended yet. */
  upcoming: number
  /** Unpaid holds that are still live. */
  holds: number
  awaitingReview: number
  canClose: boolean
}

export type CloseVenueRequest = {
  confirmName: string
}
