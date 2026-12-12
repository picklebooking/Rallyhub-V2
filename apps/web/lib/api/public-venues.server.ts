import "server-only"
import { cache } from "react"
import { isAxiosError } from "axios"
import { notFound } from "next/navigation"
import { headers } from "next/headers"
import type { PublicVenueResponse } from "@workspace/shared"
import { serverApiClient } from "@/lib/server-api"
import { trustedClientIpForwardHeaders } from "@/lib/server/trusted-client-ip"
/** Check existence during server rendering so an unknown slug gets the real 404 page. */
export const loadPublicVenue = cache(
  async (slug: string): Promise<PublicVenueResponse> => {
    try {
      const requestHeaders = await headers()
      return (
        await serverApiClient.get<PublicVenueResponse>(
          `/v1/public/venues/${encodeURIComponent(slug)}`,
          {
            headers: trustedClientIpForwardHeaders(
              requestHeaders,
              process.env.VERCEL === "1"
            ),
          }
        )
      ).data
    } catch (error: unknown) {
      if (isAxiosError(error) && error.response?.status === 404) notFound()
      throw error
    }
  }
)
