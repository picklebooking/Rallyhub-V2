import { VenueAdminPage } from "@/components/venue-admin/venue-admin-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenuePaymentsRoute() {
  await requireVenueWorkspace()
  return <VenueAdminPage />
}
