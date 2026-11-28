import type {
  AttachProofRequest,
  CreateReservationRequest,
  DownloadUrlResponse,
  ProofUploadUrlRequest,
  ReservationResponse,
  UploadUrlResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"
import { reservationRequest } from "./api-error"
const BASE = "/v1/reservations"
const path = (reference: string) => `${BASE}/${encodeURIComponent(reference)}`
export function createReservation(
  venueId: string,
  body: CreateReservationRequest
): Promise<ReservationResponse> {
  return reservationRequest(() =>
    apiClient.post<ReservationResponse>(BASE, body, {
      headers: { "X-Venue-Id": venueId },
    })
  )
}
export function getReservation(
  reference: string
): Promise<ReservationResponse> {
  return reservationRequest(() =>
    apiClient.get<ReservationResponse>(path(reference))
  )
}
export function markReservationPaid(
  reference: string
): Promise<ReservationResponse> {
  return reservationRequest(() =>
    apiClient.post<ReservationResponse>(`${path(reference)}/mark-paid`)
  )
}
export function attachProof(
  reference: string,
  body: AttachProofRequest
): Promise<ReservationResponse> {
  return reservationRequest(() =>
    apiClient.put<ReservationResponse>(`${path(reference)}/proof`, body)
  )
}
export function getProofUploadUrl(
  reference: string,
  body: ProofUploadUrlRequest
): Promise<UploadUrlResponse> {
  return reservationRequest(() =>
    apiClient.post<UploadUrlResponse>(
      `${path(reference)}/proof/upload-url`,
      body
    )
  )
}
export function getReceiptUrl(reference: string): Promise<DownloadUrlResponse> {
  return reservationRequest(() =>
    apiClient.get<DownloadUrlResponse>(`${path(reference)}/proof/receipt-url`)
  )
}
/** One PUT only. Never attach session credentials or automatically retry an upload. */
export async function uploadFileToUrl(
  uploadUrl: string,
  file: File
): Promise<void> {
  const response = await fetch(uploadUrl, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type },
    credentials: "omit",
  })
  if (!response.ok)
    throw new Error("Upload failed. Please try uploading the image again.")
}
