import { isAxiosError } from "axios"
import { redirect } from "next/navigation"

import { MyBookingsPage } from "@/components/site/booking/my-bookings-page"
import { getCurrentDashboardUser } from "@/lib/auth/current-dashboard-user"

export default async function Page() {
  let signedOut = false
  try {
    await getCurrentDashboardUser()
  } catch (error: unknown) {
    if (isAxiosError(error) && error.response?.status === 401) {
      signedOut = true
    } else {
      throw error
    }
  }

  if (signedOut) {
    redirect(`/sign-in?returnTo=${encodeURIComponent("/bookings")}`)
  }

  return <MyBookingsPage />
}
