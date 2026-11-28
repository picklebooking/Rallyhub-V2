"use client"
import { useQuery } from "@tanstack/react-query"
import type { PublicVenueResponse } from "@workspace/shared"
import { getPublicVenue } from "@/lib/api/public-venues"
export function usePublicVenue(
  slug: string,
  initialData?: PublicVenueResponse
) {
  return useQuery({
    queryKey: ["public-venue", slug],
    queryFn: () => getPublicVenue(slug),
    initialData,
    staleTime: 60_000,
    retry: false,
  })
}
