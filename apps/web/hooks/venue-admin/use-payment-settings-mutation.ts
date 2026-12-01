"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { PutVenuePaymentSettingsRequest } from "@workspace/shared"
import { putPaymentSettings } from "@/lib/api/venue-admin"
import { invalidatePublicVenue } from "@/lib/queries/invalidate-venue"
import { venueKeys } from "@/lib/queries/venue-keys"

type Notifications = {
  onSuccess?: () => void
  onError?: (error: Error) => void
}

export function usePaymentSettingsMutation(
  venueId: string,
  notifications: Notifications = {}
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: PutVenuePaymentSettingsRequest) =>
      putPaymentSettings(venueId, body),
    retry: false,
    onSuccess: async (data) => {
      client.setQueryData(venueKeys.paymentSettings(venueId), data)
      await Promise.all([
        client.invalidateQueries({ queryKey: venueKeys.managed }),
        invalidatePublicVenue(client),
      ])
      notifications.onSuccess?.()
    },
    onError: notifications.onError,
  })
}
