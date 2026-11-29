import { OpenPlayPage } from "@/components/venue-admin/open-play/open-play-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueOpenPlayRoute() {
  await requireVenueWorkspace()
  return <OpenPlayPage />
}
