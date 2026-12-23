import type { QueryClient } from "@tanstack/react-query"
import type { ReservationResponse } from "@workspace/shared"

/**
 * Shows the reservation a mutation returned, then reloads it. Without this, a
 * failed reload would leave the page on the state from before the save.
 */
export async function applyReservation(
  client: QueryClient,
  queryKey: readonly unknown[],
  reservation: ReservationResponse
): Promise<void> {
  // A reload already in flight may hold the old state.
  await client.cancelQueries({ queryKey })
  client.setQueriesData<ReservationResponse>({ queryKey }, reservation)
  await client.invalidateQueries({ queryKey })
}
