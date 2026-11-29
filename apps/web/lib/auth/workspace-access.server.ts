import "server-only"

import { isAxiosError } from "axios"
import { cache } from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import type { ManagedVenuesResponse } from "@workspace/shared"
import { serverApiClient } from "@/lib/server-api"
import { hasManagedVenues } from "./workspace-access"

class Unauthenticated extends Error {
  constructor() {
    super("The current session is unauthenticated")
    this.name = "Unauthenticated"
  }
}

const getManagedVenuesServer = cache(async () => {
  const cookieHeader = (await cookies()).toString()
  try {
    const response = await serverApiClient.get<ManagedVenuesResponse>(
      "/v1/me/managed-venues",
      { headers: cookieHeader ? { Cookie: cookieHeader } : undefined },
    )
    return response.data.venues
  } catch (error: unknown) {
    if (isAxiosError(error) && error.response?.status === 401) {
      throw new Unauthenticated()
    }
    throw error
  }
})

async function requireVenueWorkspace(): Promise<
  ManagedVenuesResponse["venues"]
> {
  let venues: ManagedVenuesResponse["venues"] | undefined
  let unauthenticated = false
  try {
    venues = await getManagedVenuesServer()
  } catch (error: unknown) {
    if (error instanceof Unauthenticated) unauthenticated = true
    else throw error
  }

  if (unauthenticated) redirect("/sign-in")
  if (!venues || !hasManagedVenues(venues)) redirect("/bookings")
  return venues
}

export { getManagedVenuesServer, requireVenueWorkspace }
