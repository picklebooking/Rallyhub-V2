import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { DashboardUserProvider } from "@/components/dashboard/dashboard-user-provider"
import { BrandThemeProvider } from "@/components/theme/brand-theme-provider"
import { getCurrentDashboardUser } from "@/lib/auth/current-dashboard-user"
import { VenueWorkspaceShell } from "@/components/venue-admin/shell/venue-workspace-shell"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  let user

  try {
    user = await getCurrentDashboardUser()
  } catch {
    redirect("/sign-in")
  }

  await requireVenueWorkspace()

  return (
    <BrandThemeProvider>
      <DashboardUserProvider user={user}>
        <VenueWorkspaceShell>{children}</VenueWorkspaceShell>
      </DashboardUserProvider>
    </BrandThemeProvider>
  )
}
