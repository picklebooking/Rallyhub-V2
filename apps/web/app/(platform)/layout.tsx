import type { Metadata } from "next"

import { PlatformShell } from "@/components/platform/platform-shell"
import { BrandThemeProvider } from "@/components/theme/brand-theme-provider"
import { getCurrentDashboardUser } from "@/lib/auth/current-dashboard-user"
import { requirePlatformAdmin } from "@/lib/auth/platform-access.server"

export const metadata: Metadata = {
  title: "Owner invites",
  robots: { index: false, follow: false },
}

export default async function PlatformLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await requirePlatformAdmin()
  const user = await getCurrentDashboardUser()

  return (
    <BrandThemeProvider>
      <PlatformShell user={user}>{children}</PlatformShell>
    </BrandThemeProvider>
  )
}
