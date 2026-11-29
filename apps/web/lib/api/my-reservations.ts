import type { MyReservationsResponse } from "@workspace/shared"
import { apiClient } from "@/lib/axios"

export async function getMyReservations(): Promise<MyReservationsResponse> {
  const response = await apiClient.get<MyReservationsResponse>(
    "/v1/me/reservations",
  )
  return response.data
}
