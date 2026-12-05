import type {
  ListPublicVenuesResponse,
  PublicEquipmentQuery,
  PublicEquipmentResponse,
  PublicVenueResponse,
  VenueAvailabilityResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"
const BASE = "/v1/public/venues"
export async function listPublicVenues(): Promise<ListPublicVenuesResponse> {
  return (await apiClient.get<ListPublicVenuesResponse>(BASE)).data
}
export async function getPublicVenue(
  slug: string
): Promise<PublicVenueResponse> {
  return (
    await apiClient.get<PublicVenueResponse>(
      `${BASE}/${encodeURIComponent(slug)}`
    )
  ).data
}
export async function getVenueAvailability(
  slug: string,
  date: string
): Promise<VenueAvailabilityResponse> {
  return (
    await apiClient.get<VenueAvailabilityResponse>(
      `${BASE}/${encodeURIComponent(slug)}/availability`,
      { params: { date } }
    )
  ).data
}
/** Rentable equipment with units free for the cart window (both bounds or none). */
export async function getPublicEquipment(
  slug: string,
  window: PublicEquipmentQuery
): Promise<PublicEquipmentResponse> {
  return (
    await apiClient.get<PublicEquipmentResponse>(
      `${BASE}/${encodeURIComponent(slug)}/equipment`,
      { params: window }
    )
  ).data
}
