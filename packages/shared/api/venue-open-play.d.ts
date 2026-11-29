export type VenueOpenPlayQuery = {
  /** Venue-local date, inclusive. */
  from: string
  /** Venue-local date, inclusive. */
  to: string
}

export type VenueOpenPlayGame = {
  bookingId: string
  start: string
  end: string
  court: { id: string; name: string }
  capacity: number
  confirmedSeats: number
  isPublic: boolean
  hostName: string | null
}

export type VenueOpenPlayResponse = {
  timezone: string
  games: VenueOpenPlayGame[]
}
