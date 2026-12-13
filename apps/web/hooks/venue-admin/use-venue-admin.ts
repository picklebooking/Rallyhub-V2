"use client"

import { venueKeys } from "@/lib/queries/venue-keys"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import type { ProofUploadUrlRequest } from "@workspace/shared"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import { getReceiptUrl, uploadFileToUrl } from "@/lib/api/reservations"
import {
  confirmReservation,
  getManagedVenues,
  getPaymentSettings,
  getQrUploadUrl,
  putPaymentQr,
  rejectReservation,
} from "@/lib/api/venue-admin"

const managedVenuesKey = venueKeys.managed
const paymentSettingsKey = (venueId: string) =>
  venueKeys.paymentSettings(venueId)

/** Venues the signed-in user manages; empty for plain players. Never polled. */
function useManagedVenues() {
  return useQuery({
    queryKey: managedVenuesKey,
    queryFn: getManagedVenues,
    staleTime: 5 * 60_000,
    retry: false,
  })
}

function usePaymentSettings(venueId: string | undefined) {
  return useQuery({
    queryKey: paymentSettingsKey(venueId ?? ""),
    queryFn: () => getPaymentSettings(venueId as string),
    enabled: !!venueId,
    staleTime: 30_000,
    retry: false,
  })
}

/** Three sequential steps, each a single request: link, upload, save the key. */
function useUploadQr(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (file: File) => {
      const link = await getQrUploadUrl(venueId, {
        contentType: file.type as ProofUploadUrlRequest["contentType"],
        sizeBytes: file.size,
      })
      await uploadFileToUrl(link.uploadUrl, file)
      return putPaymentQr(venueId, link.key)
    },
    retry: false,
    onSuccess: (data) => {
      client.setQueryData(paymentSettingsKey(venueId), data)
      void client.invalidateQueries({ queryKey: managedVenuesKey })
      toast.success("QR code updated")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

function invalidateVenueReservations(client: QueryClient, venueId: string) {
  return client.invalidateQueries({ queryKey: ["venue-reservations", venueId] })
}

function useResolveReservation(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({
      reference,
      action,
      reason,
    }: {
      reference: string
      action: "confirm" | "reject"
      reason?: string
    }) =>
      action === "confirm"
        ? confirmReservation(reference)
        : rejectReservation(reference, reason ? { reason } : {}),
    retry: false,
    onSuccess: (_data, { action }) => {
      toast.success(
        action === "confirm" ? "Reservation confirmed" : "Reservation rejected"
      )
      return Promise.all([
        invalidateVenueReservations(client, venueId),
        client.invalidateQueries({ queryKey: venueKeys.dashboard(venueId) }),
        client.invalidateQueries({ queryKey: ["venue-pulse", venueId] }),
        client.invalidateQueries({ queryKey: venueKeys.schedule(venueId) }),
        client.invalidateQueries({ queryKey: ["venue-players", venueId] }),
      ])
    },
    // The dialog shows slot conflicts inline; other errors surface as a toast.
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

/** Receipt links expire in minutes, so fetch one only when the admin asks. */
function useOpenReceipt() {
  return useMutation({
    mutationFn: (reference: string) => getReceiptUrl(reference),
    retry: false,
    onSuccess: ({ url }) => {
      window.open(url, "_blank", "noopener,noreferrer")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export {
  managedVenuesKey,
  useManagedVenues,
  useOpenReceipt,
  usePaymentSettings,
  useResolveReservation,
  useUploadQr,
}
