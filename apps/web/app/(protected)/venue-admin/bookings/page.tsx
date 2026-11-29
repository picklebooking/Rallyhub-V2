import { BookingsPage } from "@/components/venue-admin/bookings/bookings-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueBookingsRoute() {
  await requireVenueWorkspace()
  return <BookingsPage />
}
