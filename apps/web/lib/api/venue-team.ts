import type {
  AcceptTeamInviteResponse,
  CreateTeamInviteRequest,
  CreateTeamInviteResponse,
  ListTeamInvitesResponse,
  PreviewTeamInviteResponse,
  TeamRole,
  VenueTeamMember,
  VenueTeamResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"

const path = (venueId: string) =>
  `/v1/venues/${encodeURIComponent(venueId)}/team`

const invitesPath = (venueId: string) => `${path(venueId)}/invites`

export async function getVenueTeam(venueId: string): Promise<VenueTeamResponse> {
  const { data } = await apiClient.get<VenueTeamResponse>(path(venueId))
  return data
}

export async function removeVenueTeamMember(
  venueId: string,
  memberId: string
): Promise<void> {
  await apiClient.delete(`${path(venueId)}/${encodeURIComponent(memberId)}`)
}

export async function changeVenueTeamRole(
  venueId: string,
  memberId: string,
  role: TeamRole
): Promise<VenueTeamMember> {
  const { data } = await apiClient.patch<VenueTeamMember>(
    `${path(venueId)}/${encodeURIComponent(memberId)}`,
    { role }
  )
  return data
}

export async function getTeamInvites(
  venueId: string
): Promise<ListTeamInvitesResponse> {
  const { data } = await apiClient.get<ListTeamInvitesResponse>(
    invitesPath(venueId)
  )
  return data
}

export async function createTeamInvite(
  venueId: string,
  body: CreateTeamInviteRequest
): Promise<CreateTeamInviteResponse> {
  const { data } = await apiClient.post<CreateTeamInviteResponse>(
    invitesPath(venueId),
    body
  )
  return data
}

export async function resendTeamInvite(
  venueId: string,
  inviteId: string
): Promise<CreateTeamInviteResponse> {
  const { data } = await apiClient.post<CreateTeamInviteResponse>(
    `${invitesPath(venueId)}/${encodeURIComponent(inviteId)}/resend`
  )
  return data
}

export async function revokeTeamInvite(
  venueId: string,
  inviteId: string
): Promise<void> {
  await apiClient.delete(
    `${invitesPath(venueId)}/${encodeURIComponent(inviteId)}`
  )
}

export async function previewTeamInvite(
  token: string
): Promise<PreviewTeamInviteResponse> {
  const { data } = await apiClient.post<PreviewTeamInviteResponse>(
    "/v1/team-invites/preview",
    { token }
  )
  return data
}

export async function acceptTeamInvite(
  token: string
): Promise<AcceptTeamInviteResponse> {
  const { data } = await apiClient.post<AcceptTeamInviteResponse>(
    "/v1/team-invites/accept",
    { token }
  )
  return data
}
