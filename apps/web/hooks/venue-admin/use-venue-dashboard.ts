"use client"

import { venueKeys } from "@/lib/queries/venue-keys"

import { useQuery } from "@tanstack/react-query"

import { getVenueDashboard } from "@/lib/api/venue-dashboard"

const venueDashboardKey = (venueId: string, date?: string) =>
  [...venueKeys.dashboard(venueId), date ?? "today"] as const

/** One request per venue and day; refreshes on focus, never polled. */
function useVenueDashboard(venueId: string | undefined, date?: string) {
  return useQuery({
    queryKey: venueDashboardKey(venueId ?? "", date),
    queryFn: () => getVenueDashboard(venueId as string, date),
    enabled: !!venueId,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
  })
}

export { useVenueDashboard, venueDashboardKey }
