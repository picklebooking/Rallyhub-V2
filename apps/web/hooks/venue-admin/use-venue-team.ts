"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import type { CreateTeamInviteRequest, TeamRole } from "@workspace/shared"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  changeVenueTeamRole,
  createTeamInvite,
  getTeamInvites,
  getVenueTeam,
  removeVenueTeamMember,
  resendTeamInvite,
  revokeTeamInvite,
} from "@/lib/api/venue-team"

const teamKey = (venueId: string) => ["venue-team", venueId] as const
const invitesKey = (venueId: string) => ["venue-team-invites", venueId] as const

function refreshInvites(client: QueryClient, venueId: string) {
  return client.invalidateQueries({ queryKey: invitesKey(venueId) })
}

function useVenueTeam(venueId: string | undefined) {
  return useQuery({
    queryKey: teamKey(venueId ?? ""),
    queryFn: () => getVenueTeam(venueId as string),
    enabled: !!venueId,
    staleTime: 30_000,
    retry: false,
  })
}

function useTeamInvites(venueId: string, enabled: boolean) {
  return useQuery({
    queryKey: invitesKey(venueId),
    queryFn: () => getTeamInvites(venueId),
    enabled,
    staleTime: 30_000,
    retry: false,
  })
}

function useInviteTeammate(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    // The response carries the invite token: drop it once unused.
    gcTime: 0,
    mutationFn: (body: CreateTeamInviteRequest) =>
      createTeamInvite(venueId, body),
    retry: false,
    onSuccess: () => refreshInvites(client, venueId),
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

function useResendInvite(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    // The response carries the invite token: drop it once unused.
    gcTime: 0,
    mutationFn: (inviteId: string) => resendTeamInvite(venueId, inviteId),
    retry: false,
    onSuccess: () => refreshInvites(client, venueId),
    onError: (error) => {
      toast.error(getApiErrorMessage(error))
      return refreshInvites(client, venueId)
    },
  })
}

function useRevokeInvite(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (inviteId: string) => revokeTeamInvite(venueId, inviteId),
    retry: false,
    onSuccess: () => {
      toast.success("Invite revoked")
      return refreshInvites(client, venueId)
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error))
      return refreshInvites(client, venueId)
    },
  })
}

function useRemoveTeamMember(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (memberId: string) => removeVenueTeamMember(venueId, memberId),
    retry: false,
    onSuccess: () => {
      toast.success("Access removed")
      return client.invalidateQueries({ queryKey: teamKey(venueId) })
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

function useChangeTeamRole(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ memberId, role }: { memberId: string; role: TeamRole }) =>
      changeVenueTeamRole(venueId, memberId, role),
    retry: false,
    onSuccess: (_member, { role }) => {
      toast.success(role === "OWNER" ? "Now an owner" : "Now staff here")
      // Stepping down changes what this account may see.
      return Promise.all([
        client.invalidateQueries({ queryKey: teamKey(venueId) }),
        client.invalidateQueries({ queryKey: ["managed-venues"] }),
        refreshInvites(client, venueId),
      ])
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export {
  useChangeTeamRole,
  useInviteTeammate,
  useRemoveTeamMember,
  useResendInvite,
  useRevokeInvite,
  useTeamInvites,
  useVenueTeam,
}
