import type { QueryClient } from "@tanstack/react-query"
import { venueKeys } from "./venue-keys.ts"

export function invalidatePublicVenue(client: QueryClient) {
  // Public queries use slugs; mutations have IDs. Invalidate the public prefixes.
  return Promise.all([
    client.invalidateQueries({ queryKey: venueKeys.publicList }),
    client.invalidateQueries({ queryKey: venueKeys.publicDetail }),
    client.invalidateQueries({ queryKey: venueKeys.availability }),
  ])
}

/** Court, closure and booking-rule changes affect both operational and public views. */
export function invalidateVenueSchedule(client: QueryClient, venueId: string) {
  return Promise.all([
    client.invalidateQueries({ queryKey: venueKeys.dashboard(venueId) }),
    client.invalidateQueries({ queryKey: venueKeys.schedule(venueId) }),
    invalidatePublicVenue(client),
  ])
}
