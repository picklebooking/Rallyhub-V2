"use client"

import { invalidateVenueSchedule } from "@/lib/queries/invalidate-venue"

import { venueKeys } from "@/lib/queries/venue-keys"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import type { CourtStatus } from "@workspace/shared"
import { toast } from "sonner"

import { managedVenuesKey } from "@/hooks/venue-admin/use-venue-admin"
import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  createCourt,
  deleteCourt,
  listCourts,
  updateCourt,
} from "@/lib/api/venue-courts"

const courtsKey = (venueId: string) => venueKeys.courts(venueId)

/** Courts feed the dashboard schedule too, so refresh both on any change. */
function refresh(client: QueryClient, venueId: string) {
  return Promise.all([
    client.invalidateQueries({ queryKey: courtsKey(venueId) }),
    invalidateVenueSchedule(client, venueId),
    // An active court can complete setup and activate the venue server-side.
    client.invalidateQueries({ queryKey: managedVenuesKey }),
  ])
}

function useCourts(venueId: string | undefined) {
  return useQuery({
    queryKey: courtsKey(venueId ?? ""),
    queryFn: () => listCourts(venueId as string),
    enabled: !!venueId,
    staleTime: 30_000,
    retry: false,
  })
}

function useCreateCourt(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => createCourt(venueId, name),
    retry: false,
    onSuccess: () => {
      toast.success("Court added")
      return refresh(client, venueId)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

function useUpdateCourt(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (args: {
      courtId: string
      name?: string
      status?: CourtStatus
    }) =>
      updateCourt(venueId, args.courtId, {
        name: args.name,
        status: args.status,
      }),
    retry: false,
    onSuccess: () => {
      toast.success("Court updated")
      return refresh(client, venueId)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

function useDeleteCourt(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (courtId: string) => deleteCourt(venueId, courtId),
    retry: false,
    onSuccess: () => {
      toast.success("Court deleted")
      return refresh(client, venueId)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export { useCourts, useCreateCourt, useDeleteCourt, useUpdateCourt }
