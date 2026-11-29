import { VenueAdminPage } from "@/components/venue-admin/venue-admin-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueAdminRoute() {
  await requireVenueWorkspace()
  return <VenueAdminPage />
}
