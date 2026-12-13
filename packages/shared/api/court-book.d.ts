export type CreateCourtBookingResponse = {
  statusCode?: number
  message?: string
  bookingReferenceID?: string
  /** Present only for Open Play bookings. Needed for `GET/PATCH/POST /v1/open-play/:bookingId/...`. */
  bookingId?: string
  /** Present only for Open Play bookings. */
  openPlayJoinToken?: string
}
