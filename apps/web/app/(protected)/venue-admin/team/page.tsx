import { TeamPage } from "@/components/venue-admin/team/team-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueTeamRoute() {
  await requireVenueWorkspace()
  return <TeamPage />
}
