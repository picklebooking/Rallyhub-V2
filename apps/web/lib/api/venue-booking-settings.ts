import type {
  PutVenueBookingSettingsRequest,
  VenueBookingSettingsResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"

const path = (venueId: string) =>
  `/venues/${encodeURIComponent(venueId)}/booking-settings`

export async function getBookingSettings(
  venueId: string
): Promise<VenueBookingSettingsResponse> {
  const { data } = await apiClient.get<VenueBookingSettingsResponse>(
    path(venueId)
  )
  return data
}

export async function putBookingSettings(
  venueId: string,
  body: PutVenueBookingSettingsRequest
): Promise<VenueBookingSettingsResponse> {
  const { data } = await apiClient.put<VenueBookingSettingsResponse>(
    path(venueId),
    body
  )
  return data
}

export async function deleteBookingSettings(venueId: string): Promise<void> {
  await apiClient.delete(path(venueId))
}
