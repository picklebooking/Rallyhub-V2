import type {
  VenueDashboardResponse,
  VenuePulseResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"
import { reservationRequest } from "./api-error"

export function getVenueDashboard(
  venueId: string,
  date?: string
): Promise<VenueDashboardResponse> {
  return reservationRequest(() =>
    apiClient.get<VenueDashboardResponse>(
      `/v1/venues/${encodeURIComponent(venueId)}/dashboard`,
      { params: date ? { date } : undefined }
    )
  )
}

export function getVenuePulse(venueId: string): Promise<VenuePulseResponse> {
  return reservationRequest(() =>
    apiClient.get<VenuePulseResponse>(
      `/v1/venues/${encodeURIComponent(venueId)}/dashboard/pulse`
    )
  )
}
