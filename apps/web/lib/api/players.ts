import type {
  VenuePlayersQuery,
  VenuePlayersResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"

const path = (venueId: string) =>
  `/v1/venues/${encodeURIComponent(venueId)}/players`

export async function getVenuePlayers(
  venueId: string,
  params: VenuePlayersQuery
): Promise<VenuePlayersResponse> {
  const { data } = await apiClient.get<VenuePlayersResponse>(path(venueId), {
    params,
  })
  return data
}

export async function exportVenuePlayers(
  venueId: string,
  params: Pick<VenuePlayersQuery, "tab" | "search">
): Promise<Blob> {
  const { data } = await apiClient.get<Blob>(`${path(venueId)}/export`, {
    params,
    responseType: "blob",
  })
  return data
}
