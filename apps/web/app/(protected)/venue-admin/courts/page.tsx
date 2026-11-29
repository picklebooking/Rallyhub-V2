import { CourtsPage } from "@/components/venue-admin/courts/courts-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueCourtsRoute() {
  await requireVenueWorkspace()
  return <CourtsPage />
}
