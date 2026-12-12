import { redirect } from "next/navigation"

import { HomePage } from "@/components/site/home/home-page"
import { getCurrentDashboardUser } from "@/lib/auth/current-dashboard-user"

import { pageMetadata } from "@/lib/site/seo"

export const metadata = pageMetadata({
  title: "Book pickleball courts",
  description:
    "Find a court, book your next game and fill the spare spots with Open Play.",
  path: "/",
})

export default async function Page() {
  try {
    await getCurrentDashboardUser()
    redirect("/dashboard")
  } catch {
    // Visitors without a Better Auth session stay on the public home page.
  }

  return <HomePage />
}
