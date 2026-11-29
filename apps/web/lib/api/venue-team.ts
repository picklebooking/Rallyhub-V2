import type {
  AddVenueTeamMemberRequest,
  VenueTeamMember,
  VenueTeamResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"

const path = (venueId: string) =>
  `/v1/venues/${encodeURIComponent(venueId)}/team`

export async function getVenueTeam(venueId: string): Promise<VenueTeamResponse> {
  const { data } = await apiClient.get<VenueTeamResponse>(path(venueId))
  return data
}

export async function addVenueTeamMember(
  venueId: string,
  body: AddVenueTeamMemberRequest
): Promise<VenueTeamMember> {
  const { data } = await apiClient.post<VenueTeamMember>(path(venueId), body)
  return data
}

export async function removeVenueTeamMember(
  venueId: string,
  memberId: string
): Promise<void> {
  await apiClient.delete(`${path(venueId)}/${encodeURIComponent(memberId)}`)
}
