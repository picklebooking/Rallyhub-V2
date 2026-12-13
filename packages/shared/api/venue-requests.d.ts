export type CreateVenueRequestRequest = {
  venueName: string
  city: string
  courtCount: number
  socialPage: string
  contactName: string
  email: string
  /** Honeypot, always empty for a person. */
  website?: string
}

export type VenueRequestSummary = Omit<CreateVenueRequestRequest, "website"> & {
  id: string
  handledAt: string | null
  createdAt: string
}

export type ListVenueRequestsResponse = {
  requests: VenueRequestSummary[]
}
