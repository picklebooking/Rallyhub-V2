import { redirect } from "next/navigation"

import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

// Temporary until the Overview lands: keep the workspace usable meanwhile.
export default async function VenueOverviewRoute() {
  await requireVenueWorkspace()
  redirect("/venue-admin/payments")
}
