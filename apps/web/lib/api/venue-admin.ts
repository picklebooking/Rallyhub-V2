import type {
  ListVenueReservationsQuery,
  ListVenueReservationsResponse,
  ManagedVenuesResponse,
  ProofUploadUrlRequest,
  PutVenuePaymentSettingsRequest,
  RejectReservationRequest,
  ReservationResponse,
  UploadUrlResponse,
  VenuePaymentSettingsResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"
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
