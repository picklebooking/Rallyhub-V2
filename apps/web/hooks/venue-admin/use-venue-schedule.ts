"use client"

import { venueKeys } from "@/lib/queries/venue-keys"

import { useEffect } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { getVenueSchedule } from "@/lib/api/venue-schedule"
import { keepPreviousForVenue } from "@/lib/queries/keep-previous-for-venue"

const SCHEDULE_STALE_MS = 30_000

function scheduleKey(
  venueId: string,
  from: string,
  to: string,
  includeCancelled: boolean
) {
  return [...venueKeys.schedule(venueId), from, to, includeCancelled] as const
}

function useVenueSchedule(
  venueId: string | undefined,
  from: string,
  to: string,
  includeCancelled = false
) {
  return useQuery({
    queryKey: scheduleKey(venueId ?? "", from, to, includeCancelled),
    queryFn: () =>
      getVenueSchedule(venueId as string, from, to, includeCancelled),
    enabled: !!venueId,
    placeholderData: keepPreviousForVenue(venueId),
    staleTime: SCHEDULE_STALE_MS,
    refetchOnWindowFocus: true,
    retry: false,
  })
}

/** Warms the cache for neighbouring ranges so stepping to them is instant. */
function usePrefetchVenueSchedules(
  venueId: string | undefined,
  ranges: readonly { from: string; to: string }[],
  includeCancelled: boolean
) {
  const queryClient = useQueryClient()
  const signature = ranges.map((r) => `${r.from}:${r.to}`).join(",")
  useEffect(() => {
    if (!venueId) return
    for (const range of signature ? signature.split(",") : []) {
      const [from, to] = range.split(":") as [string, string]
      void queryClient.prefetchQuery({
        queryKey: scheduleKey(venueId, from, to, includeCancelled),
        queryFn: () => getVenueSchedule(venueId, from, to, includeCancelled),
        staleTime: SCHEDULE_STALE_MS,
      })
    }
  }, [queryClient, venueId, signature, includeCancelled])
}

export { usePrefetchVenueSchedules, useVenueSchedule }
