import type { VenueOpenPlayResponse } from "@workspace/shared"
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
