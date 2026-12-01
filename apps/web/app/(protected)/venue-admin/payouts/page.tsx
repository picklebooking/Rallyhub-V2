import { PayoutsPage } from "@/components/venue-admin/payouts/payouts-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenuePayoutsRoute() {
  await requireVenueWorkspace()
  return <PayoutsPage />
}
