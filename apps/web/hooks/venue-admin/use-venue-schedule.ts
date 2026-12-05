"use client"

import { venueKeys } from "@/lib/queries/venue-keys"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { getVenueSchedule } from "@/lib/api/venue-schedule"

function useVenueSchedule(
  venueId: string | undefined,
  from: string,
  to: string,
  includeCancelled = false
) {
  return useQuery({
    queryKey: [...venueKeys.schedule(venueId ?? ""), from, to, includeCancelled] as const,
    queryFn: () => getVenueSchedule(venueId as string, from, to, includeCancelled),
    enabled: !!venueId,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
  })
}

export { useVenueSchedule }
