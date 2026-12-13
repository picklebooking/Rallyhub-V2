"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  closeVenue,
  getCloseCheck,
  pauseVenue,
  resumeVenue,
} from "@/lib/api/venue-lifecycle"
import { invalidatePublicVenue } from "@/lib/queries/invalidate-venue"
import { venueKeys } from "@/lib/queries/venue-keys"

const closeCheckKey = (venueId: string) =>
  ["venue-close-check", venueId] as const

function refreshVenue(client: QueryClient, venueId: string) {
  return Promise.all([
    client.invalidateQueries({ queryKey: venueKeys.managed }),
    client.invalidateQueries({ queryKey: venueKeys.detail(venueId) }),
    invalidatePublicVenue(client),
  ])
}

function useSetBookingsPaused(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (paused: boolean) =>
      paused ? pauseVenue(venueId) : resumeVenue(venueId),
    retry: false,
    onSuccess: (_, paused) => {
      toast.success(
        paused ? "Online bookings paused" : "Accepting online bookings"
      )
      return refreshVenue(client, venueId)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

/** Fetched fresh each time the dialog opens; bookings change under it. */
function useCloseCheck(venueId: string, enabled: boolean) {
  return useQuery({
    queryKey: closeCheckKey(venueId),
    queryFn: () => getCloseCheck(venueId),
    enabled,
    gcTime: 0,
    retry: false,
  })
}

const closeVenueKey = (venueId: string) => ["close-venue", venueId] as const

function useCloseVenue(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: closeVenueKey(venueId),
    mutationFn: (confirmName: string) => closeVenue(venueId, { confirmName }),
    retry: false,
    onSuccess: () => {
      toast.success("Venue closed")
      return refreshVenue(client, venueId)
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error))
      return client.invalidateQueries({ queryKey: closeCheckKey(venueId) })
    },
  })
}

export { closeVenueKey, useCloseCheck, useCloseVenue, useSetBookingsPaused }
