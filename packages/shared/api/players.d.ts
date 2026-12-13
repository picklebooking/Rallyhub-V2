export type PlayersTab = "all" | "frequent" | "recent" | "top"

export type VenuePlayersQuery = {
  tab?: PlayersTab
  search?: string
  page?: number
  pageSize?: number
}

export type VenuePlayer = {
  key: string
  name: string
  contact: string | null
  bookings: number
  /** Decimal string. */
  totalBooked: string
  /** ISO instant; null until a booking has ended. */
  lastVisit: string | null
}

export type VenuePlayersResponse = {
  timezone: string
  players: VenuePlayer[]
  page: number
  pageSize: number
  total: number
  /** Whole venue, ignoring tab and search. */
  stats: {
    totalPlayers: number
    totalBooked: string
    averageBookings: number
    frequentPlayers: number
  }
}
