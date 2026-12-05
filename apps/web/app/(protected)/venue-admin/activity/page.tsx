import { ActivityPage } from "@/components/venue-admin/activity/activity-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueActivityRoute() {
  await requireVenueWorkspace()
  return <ActivityPage />
}
