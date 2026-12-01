import { RevenuePage } from "@/components/venue-admin/revenue/revenue-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueRevenueRoute() {
  await requireVenueWorkspace()
  return <RevenuePage />
}
