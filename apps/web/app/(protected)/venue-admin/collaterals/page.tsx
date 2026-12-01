import { CollateralsPage } from "@/components/venue-admin/collaterals/collaterals-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueCollateralsRoute(): Promise<React.JSX.Element> {
  await requireVenueWorkspace()
  return <CollateralsPage />
}
