"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  addVenueTeamMember,
  getVenueTeam,
  removeVenueTeamMember,
} from "@/lib/api/venue-team"

const teamKey = (venueId: string) => ["venue-team", venueId] as const

function useVenueTeam(venueId: string | undefined) {
  return useQuery({
    queryKey: teamKey(venueId ?? ""),
    queryFn: () => getVenueTeam(venueId as string),
    enabled: !!venueId,
    staleTime: 30_000,
    retry: false,
  })
}

function useAddTeamMember(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (email: string) => addVenueTeamMember(venueId, { email }),
    retry: false,
    onSuccess: (member) => {
      toast.success(`${member.name ?? member.email} can now manage this venue`)
      return client.invalidateQueries({ queryKey: teamKey(venueId) })
    },
    onError: (error) =>
      toast.error(
        isAxiosError(error) && error.response?.status === 404
          ? "No RallyHub account uses that email. Ask them to sign up first."
          : getApiErrorMessage(error)
      ),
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

export { useAddTeamMember, useRemoveTeamMember, useVenueTeam }
