"use client"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type {
  AttachProofRequest,
  CreateReservationRequest,
  ProofUploadUrlRequest,
  ReservationResponse,
} from "@workspace/shared"
import {
  attachProof,
  createReservation,
  getProofUploadUrl,
  getReceiptUrl,
  markReservationPaid,
  uploadFileToUrl,
} from "@/lib/api/reservations"
import { reservationQueryKey } from "./use-reservation"
export function useCreateReservation(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateReservationRequest) =>
      createReservation(venueId, body),
    retry: false,
    onSuccess: (reservation) => {
      client.setQueryData(
        reservationQueryKey(reservation.reference),
        reservation
      )
      void client.invalidateQueries({ queryKey: ["venue-availability"] })
    },
  })
}
function useReservationMutation<T>(
  reference: string,
  mutationFn: (body: T) => Promise<ReservationResponse>
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    retry: false,
    onSuccess: (reservation) => {
      client.setQueryData(reservationQueryKey(reference), reservation)
      void client.invalidateQueries({
        queryKey: reservationQueryKey(reference),
      })
    },
  })
}
export function useMarkReservationPaid(reference: string) {
  return useReservationMutation(reference, () => markReservationPaid(reference))
}
export function useAttachProof(reference: string) {
  return useReservationMutation(reference, (body: AttachProofRequest) =>
    attachProof(reference, body)
  )
}
export function useProofUploadUrl(reference: string) {
  return useMutation({
    mutationFn: (body: ProofUploadUrlRequest) =>
      getProofUploadUrl(reference, body),
    retry: false,
  })
}
export function useUploadFile() {
  return useMutation({
    mutationFn: ({ uploadUrl, file }: { uploadUrl: string; file: File }) =>
      uploadFileToUrl(uploadUrl, file),
    retry: false,
  })
}
export function useReceiptUrl(reference: string) {
  return useMutation({
    mutationFn: () => getReceiptUrl(reference),
    retry: false,
  })
}
