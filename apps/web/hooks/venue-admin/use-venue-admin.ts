"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import type {
  ProofUploadUrlRequest,
  PutVenuePaymentSettingsRequest,
  ReservationStatus,
} from "@workspace/shared"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import { getReceiptUrl, uploadFileToUrl } from "@/lib/api/reservations"
import {
  confirmReservation,
  getManagedVenues,
  getPaymentSettings,
  getQrUploadUrl,
  listVenueReservations,
  putPaymentQr,
  putPaymentSettings,
  rejectReservation,
} from "@/lib/api/venue-admin"

const managedVenuesKey = ["managed-venues"] as const
const paymentSettingsKey = (venueId: string) =>
  ["payment-settings", venueId] as const
const venueReservationsKey = (venueId: string, status?: ReservationStatus) =>
  ["venue-reservations", venueId, status ?? "all"] as const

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

function useSavePaymentSettings(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: PutVenuePaymentSettingsRequest) =>
      putPaymentSettings(venueId, body),
    retry: false,
    onSuccess: (data) => {
      client.setQueryData(paymentSettingsKey(venueId), data)
      // Saving rates can complete setup, which activates the venue server-side.
      void client.invalidateQueries({ queryKey: managedVenuesKey })
      toast.success("Payment settings saved")
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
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

/** Refreshes on mount and window focus only; the admin can also press Refresh. */
function useVenueReservations(
  venueId: string | undefined,
  status?: ReservationStatus
) {
  return useQuery({
    queryKey: venueReservationsKey(venueId ?? "", status),
    queryFn: () => listVenueReservations(venueId as string, { status }),
    enabled: !!venueId,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    retry: false,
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
        client.invalidateQueries({ queryKey: ["venue-dashboard", venueId] }),
        client.invalidateQueries({ queryKey: ["venue-pulse", venueId] }),
        client.invalidateQueries({ queryKey: ["venue-schedule", venueId] }),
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
  useSavePaymentSettings,
  useUploadQr,
  useVenueReservations,
}
