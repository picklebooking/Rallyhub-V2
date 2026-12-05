"use client"

import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { getPublicEquipment } from "@/lib/api/public-venues"
import { venueKeys } from "@/lib/queries/venue-keys"

/**
 * Rentable equipment for the player's cart window. Free units are advisory:
 * the server rechecks stock when the reservation is created.
 */
export function usePublicEquipment(
  slug: string,
  window: { start: string; end: string } | null
) {
  return useQuery({
    queryKey: [
      ...venueKeys.publicEquipment,
      slug,
      window?.start ?? null,
      window?.end ?? null,
    ],
    queryFn: () => getPublicEquipment(slug, window ?? {}),
    enabled: !!slug,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
    staleTime: 15_000,
    retry: false,
  })
}
