import type { VenueScheduleResponse } from "@workspace/shared"
import { apiClient } from "@/lib/axios"
import { reservationRequest } from "./api-error"

export function getVenueSchedule(
  venueId: string,
  from: string,
  to: string
): Promise<VenueScheduleResponse> {
  return reservationRequest(() =>
    apiClient.get<VenueScheduleResponse>(
      `/v1/venues/${encodeURIComponent(venueId)}/schedule`,
      { params: { from, to } }
    )
  )
}
