import { redirect } from "next/navigation"

import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function DashboardPage() {
  await requireVenueWorkspace()
  redirect("/venue-admin")
}
