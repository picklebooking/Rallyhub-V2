"use client"

import { invalidateVenueSchedule } from "@/lib/queries/invalidate-venue"

import { keepPreviousForVenue } from "@/lib/queries/keep-previous-for-venue"
import { venueKeys } from "@/lib/queries/venue-keys"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import type { SaveVenueClosureRequest } from "@workspace/shared"
import { toast } from "sonner"

import {
  createVenueClosure,
  deleteVenueClosure,
  listVenueClosures,
  updateVenueClosure,
} from "@/lib/api/venue-closures"

const closuresKey = (venueId: string) => venueKeys.closures(venueId)

/** A closure changes the schedule grid, the dashboard and public availability. */
function refresh(client: QueryClient, venueId: string): Promise<unknown> {
  return Promise.all([
    client.invalidateQueries({ queryKey: closuresKey(venueId) }),
    invalidateVenueSchedule(client, venueId),
  ])
}

function useVenueClosures(
  venueId: string | undefined,
  from: string,
  to: string
) {
  return useQuery({
    queryKey: [...closuresKey(venueId ?? ""), from, to] as const,
    queryFn: () => listVenueClosures(venueId as string, from, to),
    enabled: !!venueId,
    placeholderData: keepPreviousForVenue(venueId),
    staleTime: 30_000,
    retry: false,
  })
}

/** Errors are left to the dialog, which shows conflicts with their references. */
function useSaveVenueClosure(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (args: {
      closureId?: string
      input: SaveVenueClosureRequest
    }) =>
      args.closureId
        ? updateVenueClosure(venueId, args.closureId, args.input)
        : createVenueClosure(venueId, args.input),
    retry: false,
    onSuccess: (_closure, args) => {
      toast.success(args.closureId ? "Closure updated" : "Closure added")
      return refresh(client, venueId)
    },
  })
}

function useDeleteVenueClosure(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (closureId: string) => deleteVenueClosure(venueId, closureId),
    retry: false,
    onSuccess: () => {
      toast.success("Closure removed")
      return refresh(client, venueId)
    },
  })
}

export { useDeleteVenueClosure, useSaveVenueClosure, useVenueClosures }
