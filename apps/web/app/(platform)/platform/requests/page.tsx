import type { Metadata } from "next"

import { VenueRequestsPage } from "@/components/platform/venue-requests-page"
import { getCurrentDashboardUser } from "@/lib/auth/current-dashboard-user"

export const metadata: Metadata = { title: "Venue requests" }

export default async function VenueRequestsRoute() {
  const user = await getCurrentDashboardUser()
  return <VenueRequestsPage userId={user.id} />
}
