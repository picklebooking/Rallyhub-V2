import type {
  CreateManualReservationRequest,
  ExportVenueReservationsQuery,
  ListVenueReservationsQuery,
  ListVenueReservationsResponse,
  ManagedVenuesResponse,
  ProofUploadUrlRequest,
  PutVenuePaymentSettingsRequest,
  RejectReservationRequest,
  ReservationResponse,
  UploadUrlResponse,
  VenuePaymentSettingsResponse,
  VenueResponse,
  UpdateVenueRequest,
} from "@workspace/shared"
import { isAxiosError } from "axios"
import { apiClient } from "@/lib/axios"
import {
  exportReservationsPath,
  filenameFromDisposition,
  manualReservationPath,
  readBlobErrorBody,
} from "@/lib/venue-admin/request-paths"
import { reservationRequest } from "./api-error"
const venue = (id: string) => `/venues/${encodeURIComponent(id)}`
const reservation = (reference: string) =>
  `/v1/reservations/${encodeURIComponent(reference)}`
export function getPaymentSettings(
  venueId: string
): Promise<VenuePaymentSettingsResponse> {
  return reservationRequest(() =>
    apiClient.get<VenuePaymentSettingsResponse>(
      `${venue(venueId)}/payment-settings`
    )
  )
}
export function putPaymentSettings(
  venueId: string,
  body: PutVenuePaymentSettingsRequest
): Promise<VenuePaymentSettingsResponse> {
  return reservationRequest(() =>
    apiClient.put<VenuePaymentSettingsResponse>(
      `${venue(venueId)}/payment-settings`,
      body
    )
  )
}
export function getQrUploadUrl(
  venueId: string,
  body: ProofUploadUrlRequest
): Promise<UploadUrlResponse> {
  return reservationRequest(() =>
    apiClient.post<UploadUrlResponse>(
      `${venue(venueId)}/payment-qr/upload-url`,
      body
    )
  )
}
export function putPaymentQr(
  venueId: string,
  key: string
): Promise<VenuePaymentSettingsResponse> {
  return reservationRequest(() =>
    apiClient.put<VenuePaymentSettingsResponse>(
      `${venue(venueId)}/payment-qr`,
      { key }
    )
  )
}
export function listVenueReservations(
  venueId: string,
  query: ListVenueReservationsQuery = {}
): Promise<ListVenueReservationsResponse> {
  return reservationRequest(() =>
    apiClient.get<ListVenueReservationsResponse>(
      `/v1/venues/${encodeURIComponent(venueId)}/reservations`,
      { params: query }
    )
  )
}
export function createManualReservation(
  venueId: string,
  body: CreateManualReservationRequest
): Promise<ReservationResponse> {
  return reservationRequest(() =>
    apiClient.post<ReservationResponse>(manualReservationPath(venueId), body)
  )
}
export type ReservationsExport = {
  blob: Blob
  filename: string
  /** True when the server stopped at its row cap; ask the manager to narrow filters. */
  truncated: boolean
}
export async function exportVenueReservations(
  venueId: string,
  query: ExportVenueReservationsQuery = {}
): Promise<ReservationsExport> {
  let response
  try {
    response = await apiClient.get<Blob>(exportReservationsPath(venueId), {
      params: query,
      responseType: "blob",
    })
  } catch (error: unknown) {
    // The error body arrives as a Blob too; parse it so the message survives.
    if (isAxiosError(error) && error.response) {
      const body = await readBlobErrorBody(error.response.data)
      if (body !== undefined) error.response.data = body
    }
    throw error
  }
  return {
    blob: response.data,
    filename: filenameFromDisposition(
      response.headers["content-disposition"] as string | undefined,
      "bookings.csv"
    ),
    truncated: response.headers["x-truncated"] === "true",
  }
}
export function confirmReservation(
  reference: string
): Promise<ReservationResponse> {
  return reservationRequest(() =>
    apiClient.post<ReservationResponse>(`${reservation(reference)}/confirm`)
  )
}
export function rejectReservation(
  reference: string,
  body: RejectReservationRequest = {}
): Promise<ReservationResponse> {
  return reservationRequest(() =>
    apiClient.post<ReservationResponse>(
      `${reservation(reference)}/reject`,
      body
    )
  )
}
export function getManagedVenues(): Promise<ManagedVenuesResponse> {
  return reservationRequest(() =>
    apiClient.get<ManagedVenuesResponse>("/v1/me/managed-venues")
  )
}

export type VenueImages = { cover: string | null; logo: string | null }
export type VenueImageKind = "cover" | "logo"

export function getVenue(venueId: string): Promise<VenueResponse> {
  return reservationRequest(() => apiClient.get<VenueResponse>(venue(venueId)))
}
export function updateVenue(
  venueId: string,
  body: UpdateVenueRequest
): Promise<VenueResponse> {
  return reservationRequest(() =>
    apiClient.patch<VenueResponse>(venue(venueId), body)
  )
}
export function getVenueImages(venueId: string): Promise<VenueImages> {
  return reservationRequest(() =>
    apiClient.get<VenueImages>(`${venue(venueId)}/images`)
  )
}
export function getVenueImageUploadUrl(
  venueId: string,
  kind: VenueImageKind,
  body: ProofUploadUrlRequest
): Promise<UploadUrlResponse> {
  return reservationRequest(() =>
    apiClient.post<UploadUrlResponse>(
      `${venue(venueId)}/images/${kind}/upload-url`,
      body
    )
  )
}
export function saveVenueImage(
  venueId: string,
  kind: VenueImageKind,
  key: string
): Promise<VenueImages> {
  return reservationRequest(() =>
    apiClient.put<VenueImages>(`${venue(venueId)}/images/${kind}`, { key })
  )
}
export function removeVenueImage(
  venueId: string,
  kind: VenueImageKind
): Promise<VenueImages> {
  return reservationRequest(() =>
    apiClient.delete<VenueImages>(`${venue(venueId)}/images/${kind}`)
  )
}
