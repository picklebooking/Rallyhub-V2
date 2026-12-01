import { PlayersPage } from "@/components/venue-admin/players/players-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenuePlayersRoute(): Promise<React.JSX.Element> {
  await requireVenueWorkspace()
  return <PlayersPage />
}
