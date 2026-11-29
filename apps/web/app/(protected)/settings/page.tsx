import { SettingsPage } from "@/components/settings/settings-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function SettingsRoute() {
  await requireVenueWorkspace()
  return <SettingsPage />
}
