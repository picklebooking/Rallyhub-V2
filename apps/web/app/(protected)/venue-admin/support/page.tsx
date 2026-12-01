import { SupportPage } from "@/components/venue-admin/support/support-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueSupportRoute() {
  await requireVenueWorkspace()
  return <SupportPage />
}
