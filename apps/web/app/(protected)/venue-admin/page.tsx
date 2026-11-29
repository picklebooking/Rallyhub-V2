import { OverviewPage } from "@/components/venue-admin/overview/overview-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueOverviewRoute() {
  await requireVenueWorkspace()
  return <OverviewPage />
}
