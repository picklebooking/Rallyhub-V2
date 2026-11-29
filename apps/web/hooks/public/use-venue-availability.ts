"use client"
import { useQuery } from "@tanstack/react-query"
import { getVenueAvailability } from "@/lib/api/public-venues"
export function useVenueAvailability(slug: string, date: string) {
  return useQuery({
    queryKey: ["venue-availability", slug, date],
    queryFn: () => getVenueAvailability(slug, date),
    enabled: !!slug && !!date,
    // Refetch on date changes / focus only; availability is never polled.
    refetchInterval: false,
    refetchOnWindowFocus: false,
    retry: false,
  })
}
