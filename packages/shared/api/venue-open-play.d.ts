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
  isVenueHosted: boolean
}

export type VenueCancelledGame = Pick<
  VenueOpenPlayGame,
  "bookingId" | "start" | "end" | "court" | "hostName" | "isVenueHosted"
> & { cancelledAt: string }

export type VenueOpenPlayResponse = {
  timezone: string
  games: VenueOpenPlayGame[]
  cancelled: VenueCancelledGame[]
}

export type CreateHostedGameRequest = {
  courtId: string
  /** ISO instant with offset. */
  start: string
  durationHours: number
  capacity: number
  isPublic: boolean
}

export type CreateHostedGameResponse = {
  bookingId: string
}
