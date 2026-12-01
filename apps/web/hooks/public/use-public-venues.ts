"use client"

import { venueKeys } from "@/lib/queries/venue-keys"
import { useQuery } from "@tanstack/react-query"
import { listPublicVenues } from "@/lib/api/public-venues"
export function usePublicVenues() {
  return useQuery({
    queryKey: venueKeys.publicList,
    queryFn: listPublicVenues,
    staleTime: 60_000,
    retry: false,
  })
}
