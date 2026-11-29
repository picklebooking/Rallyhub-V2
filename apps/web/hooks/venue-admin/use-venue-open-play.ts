"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { getVenueOpenPlay } from "@/lib/api/venue-open-play"

function useVenueOpenPlay(
  venueId: string | undefined,
  from: string,
  to: string
) {
  return useQuery({
    queryKey: ["venue-open-play", venueId ?? "", from, to] as const,
    queryFn: () => getVenueOpenPlay(venueId as string, from, to),
    enabled: !!venueId,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: false,
  })
}

export { useVenueOpenPlay }
