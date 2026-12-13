import type {
  CreateHostedGameRequest,
  CreateHostedGameResponse,
  VenueOpenPlayResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"
import { reservationRequest } from "./api-error"

export function getVenueOpenPlay(
  venueId: string,
  from: string,
  to: string
): Promise<VenueOpenPlayResponse> {
  return reservationRequest(() =>
    apiClient.get<VenueOpenPlayResponse>(
      `/v1/venues/${encodeURIComponent(venueId)}/open-play`,
      { params: { from, to } }
    )
  )
}

export function createHostedGame(
  venueId: string,
  body: CreateHostedGameRequest
): Promise<CreateHostedGameResponse> {
  return reservationRequest(() =>
    apiClient.post<CreateHostedGameResponse>(
      `/v1/venues/${encodeURIComponent(venueId)}/open-play`,
      body
    )
  )
}

export function cancelVenueGame(
  venueId: string,
  bookingId: string
): Promise<void> {
  return reservationRequest(() =>
    apiClient.post<void>(
      `/v1/venues/${encodeURIComponent(venueId)}/open-play/${encodeURIComponent(bookingId)}/cancel`
    )
  )
}
