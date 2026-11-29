import { useQuery } from "@tanstack/react-query"
import { getMyReservations } from "@/lib/api/my-reservations"

export const myReservationsQueryKey = ["my-reservations"] as const

export function useMyReservations() {
  return useQuery({
    queryKey: myReservationsQueryKey,
    queryFn: getMyReservations,
    retry: false,
  })
}
