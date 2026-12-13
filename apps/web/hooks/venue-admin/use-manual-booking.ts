"use client"

import { invalidateVenueSchedule } from "@/lib/queries/invalidate-venue"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { CreateManualReservationRequest } from "@workspace/shared"

import { createManualReservation } from "@/lib/api/venue-admin"

/**
 * Errors stay with the dialog so it can show slot conflicts inline. A new
 * booking changes the bookings list, the calendar and the dashboard.
 */
function useManualBooking(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateManualReservationRequest) =>
      createManualReservation(venueId, body),
    retry: false,
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["venue-reservations", venueId] }),
        invalidateVenueSchedule(client, venueId),
        client.invalidateQueries({ queryKey: ["venue-players", venueId] }),
      ]),
  })
}

export { useManualBooking }
