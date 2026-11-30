"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type {
  PutVenueBookingSettingsRequest,
  VenueBookingSettingsResponse,
} from "@workspace/shared"

import {
  deleteBookingSettings,
  getBookingSettings,
  putBookingSettings,
} from "@/lib/api/venue-booking-settings"

const bookingSettingsKey = (venueId: string) =>
  ["booking-settings", venueId] as const

function useBookingSettings(venueId: string | undefined) {
  return useQuery({
    queryKey: bookingSettingsKey(venueId ?? ""),
    queryFn: () => getBookingSettings(venueId as string),
    enabled: !!venueId,
    staleTime: 30_000,
    retry: false,
  })
}

/** Silent: the Rates and hours page reports the outcome of its two saves. */
function useSaveBookingSettings(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: PutVenueBookingSettingsRequest) =>
      putBookingSettings(venueId, body),
    retry: false,
    onSuccess: (data) => {
      client.setQueryData(bookingSettingsKey(venueId), data)
      // Opening hours drive the dashboard timeline and utilization.
      void client.invalidateQueries({ queryKey: ["venue-dashboard", venueId] })
    },
  })
}

/** Deletes the venue's custom settings, then reads back the defaults. */
function useResetBookingSettings(venueId: string) {
  const client = useQueryClient()
  return useMutation<VenueBookingSettingsResponse, Error, void>({
    mutationFn: async () => {
      await deleteBookingSettings(venueId)
      return getBookingSettings(venueId)
    },
    retry: false,
    onSuccess: (data) => {
      client.setQueryData(bookingSettingsKey(venueId), data)
      void client.invalidateQueries({ queryKey: ["venue-dashboard", venueId] })
    },
  })
}

export { useBookingSettings, useResetBookingSettings, useSaveBookingSettings }
