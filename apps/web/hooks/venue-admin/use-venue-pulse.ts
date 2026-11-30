"use client"

import { useQuery } from "@tanstack/react-query"

import { getVenuePulse } from "@/lib/api/venue-dashboard"

const venuePulseKey = (venueId: string) => ["venue-pulse", venueId] as const

/** Month to date for one venue; a separate request so it never blocks the day view. */
function useVenuePulse(venueId: string | undefined) {
  return useQuery({
    queryKey: venuePulseKey(venueId ?? ""),
    queryFn: () => getVenuePulse(venueId as string),
    enabled: !!venueId,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    retry: false,
  })
}

export { useVenuePulse, venuePulseKey }
