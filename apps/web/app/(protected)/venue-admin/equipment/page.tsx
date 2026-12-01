import { EquipmentPage } from "@/components/venue-admin/equipment/equipment-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueEquipmentRoute(): Promise<React.JSX.Element> {
  await requireVenueWorkspace()
  return <EquipmentPage />
}
