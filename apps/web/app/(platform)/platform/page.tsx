import { OwnerInvitesPage } from "@/components/platform/owner-invites-page"
import { getCurrentDashboardUser } from "@/lib/auth/current-dashboard-user"

export default async function PlatformRoute() {
  const user = await getCurrentDashboardUser()
  return <OwnerInvitesPage userId={user.id} />
}
