import type {
  CourtResponse,
  CourtStatus,
  GetAllCourtsResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"

const withVenue = (venueId: string) => ({ headers: { "X-Venue-Id": venueId } })

export async function listCourts(venueId: string): Promise<CourtResponse[]> {
  const { data } = await apiClient.get<GetAllCourtsResponse>(
    "/courts",
    withVenue(venueId)
  )
  return data.courts
}

export async function createCourt(
  venueId: string,
  name: string
): Promise<CourtResponse> {
  const { data } = await apiClient.post<CourtResponse>(
    "/courts",
    { name },
    withVenue(venueId)
  )
  return data
}

export async function updateCourt(
  venueId: string,
  courtId: string,
  body: { name?: string; status?: CourtStatus }
): Promise<CourtResponse> {
  const { data } = await apiClient.patch<CourtResponse>(
    `/courts/${encodeURIComponent(courtId)}`,
    body,
    withVenue(venueId)
  )
  return data
}

export async function deleteCourt(
  venueId: string,
  courtId: string
): Promise<void> {
  await apiClient.delete(
    `/courts/${encodeURIComponent(courtId)}`,
    withVenue(venueId)
  )
}
