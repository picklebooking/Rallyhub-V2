import type { Metadata } from "next"

import { ReportedReviewsPage } from "@/components/platform/reported-reviews-page"
import { getCurrentDashboardUser } from "@/lib/auth/current-dashboard-user"

export const metadata: Metadata = { title: "Reported reviews" }

export default async function ReportedReviewsRoute() {
  const user = await getCurrentDashboardUser()
  return <ReportedReviewsPage userId={user.id} />
}
