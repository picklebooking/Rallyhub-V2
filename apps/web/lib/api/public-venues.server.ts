import "server-only"
import { isAxiosError } from "axios"
import { notFound } from "next/navigation"
import type { PublicVenueResponse } from "@workspace/shared"
import { serverApiClient } from "@/lib/server-api"
/** Check existence during server rendering so an unknown slug gets the real 404 page. */
export async function loadPublicVenue(
  slug: string
): Promise<PublicVenueResponse> {
  try {
    return (
      await serverApiClient.get<PublicVenueResponse>(
        `/v1/public/venues/${encodeURIComponent(slug)}`
      )
    ).data
  } catch (error: unknown) {
    if (isAxiosError(error) && error.response?.status === 404) notFound()
    throw error
  }
}
