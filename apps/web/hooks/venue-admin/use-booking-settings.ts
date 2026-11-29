"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import type { PutVenueBookingSettingsRequest } from "@workspace/shared"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import {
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
      toast.success("Booking hours saved")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export { useBookingSettings, useSaveBookingSettings }
