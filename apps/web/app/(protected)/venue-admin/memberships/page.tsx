import { MembershipsPage } from "@/components/venue-admin/memberships/memberships-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueMembershipsRoute(): Promise<React.JSX.Element> {
  await requireVenueWorkspace()
  return <MembershipsPage />
}
