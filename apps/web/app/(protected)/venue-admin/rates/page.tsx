import { RatesPage } from "@/components/venue-admin/rates/rates-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueRatesRoute() {
  await requireVenueWorkspace()
  return <RatesPage />
}
