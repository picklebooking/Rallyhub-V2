import { CalendarPage } from "@/components/venue-admin/calendar/calendar-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenueCalendarRoute() {
  await requireVenueWorkspace()
  return <CalendarPage />
}
