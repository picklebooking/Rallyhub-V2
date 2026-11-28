"use client"
import { useRef } from "react"
import { useQuery } from "@tanstack/react-query"
import { authClient } from "@/lib/auth/auth-client"
import { getReservation } from "@/lib/api/reservations"
import { pollInterval } from "@/lib/booking/reservation-polling"
export const reservationQueryKey = (reference: string, actorId?: string) =>
  actorId
    ? (["reservation", reference, actorId] as const)
    : (["reservation", reference] as const)
export function useReservation(reference: string) {
  const { data: session } = authClient.useSession()
  const actorId = session?.user.id
  const consecutiveErrors = useRef(new Map<string, number>())
  return useQuery({
    queryKey: reservationQueryKey(reference, actorId),
    queryFn: async () => {
      try {
        const reservation = await getReservation(reference)
        consecutiveErrors.current.set(reference, 0)
        return reservation
      } catch (error: unknown) {
        consecutiveErrors.current.set(
          reference,
          (consecutiveErrors.current.get(reference) ?? 0) + 1
        )
        throw error
      }
    },
    enabled: !!reference && !!actorId,
    retry: false,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: false,
    refetchInterval: (query) =>
      pollInterval(
        query.state.data?.status,
        consecutiveErrors.current.get(reference) ?? 0
      ),
  })
}
