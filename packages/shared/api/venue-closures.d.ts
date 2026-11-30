export type VenueClosureScope = "VENUE" | "COURTS"
export type VenueClosureReason =
  | "MAINTENANCE"
  | "WEATHER"
  | "PRIVATE_EVENT"
  | "HOLIDAY"
  | "OTHER"

export type SaveVenueClosureRequest = {
  scope: VenueClosureScope
  courtIds: string[]
  reason: VenueClosureReason
  note?: string | null
  localDate: string
  allDay: boolean
  /** Venue-local wall time, HH:mm. Required for timed closures. */
  startTime?: string | null
  /** End-exclusive; 24:00 is permitted. */
  endTime?: string | null
}

export type VenueClosure = {
  id: string
  venueId: string
  scope: VenueClosureScope
  courtIds: string[]
  reason: VenueClosureReason
  note: string | null
  localDate: string
  allDay: boolean
  startsAt: string
  endsAt: string
  createdById: string
  updatedById: string
  createdAt: string
  updatedAt: string
}

export type VenueClosureConflict = {
  code: "CLOSURE_BOOKING_CONFLICT"
  references: string[]
}
