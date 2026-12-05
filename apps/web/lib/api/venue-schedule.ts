import type { VenueScheduleResponse } from "@workspace/shared"
import { apiClient } from "@/lib/axios"
import { scheduleParams, schedulePath } from "@/lib/venue-admin/request-paths"
import { reservationRequest } from "./api-error"

export function getVenueSchedule(
  venueId: string,
  from: string,
  to: string,
  includeCancelled?: boolean
): Promise<VenueScheduleResponse> {
  return reservationRequest(() =>
    apiClient.get<VenueScheduleResponse>(schedulePath(venueId), {
      params: scheduleParams(from, to, includeCancelled),
    })
  )
}
