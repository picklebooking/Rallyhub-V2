"use client"

import { useQuery } from "@tanstack/react-query"
import type { ListVenueReservationsQuery } from "@workspace/shared"

import { listVenueReservations } from "@/lib/api/venue-admin"
import { keepPreviousForVenue } from "@/lib/queries/keep-previous-for-venue"

/** Shares the "venue-reservations" prefix so confirm and reject refresh it. */
function useVenueBookings(
  venueId: string | undefined,
  query: ListVenueReservationsQuery
) {
  return useQuery({
    queryKey: ["venue-reservations", venueId ?? "", "list", query] as const,
    queryFn: () => listVenueReservations(venueId as string, query),
    enabled: !!venueId,
    placeholderData: keepPreviousForVenue(venueId),
    staleTime: 30_000,
    retry: false,
  })
}

export { useVenueBookings }
