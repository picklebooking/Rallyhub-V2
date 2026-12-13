import type { CloseVenueRequest, VenueCloseCheck } from "@workspace/shared"
import { apiClient } from "@/lib/axios"

const path = (venueId: string) => `/v1/venues/${encodeURIComponent(venueId)}`

export async function pauseVenue(venueId: string): Promise<void> {
  await apiClient.post(`${path(venueId)}/pause`)
}

export async function resumeVenue(venueId: string): Promise<void> {
  await apiClient.post(`${path(venueId)}/resume`)
}

export async function getCloseCheck(venueId: string): Promise<VenueCloseCheck> {
  const { data } = await apiClient.get<VenueCloseCheck>(
    `${path(venueId)}/close-check`
  )
  return data
}

export async function closeVenue(
  venueId: string,
  body: CloseVenueRequest
): Promise<void> {
  await apiClient.post(`${path(venueId)}/close`, body)
}
