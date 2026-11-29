import { PaymentSettingsPage } from "@/components/venue-admin/payments/payment-settings-page"
import { requireVenueWorkspace } from "@/lib/auth/workspace-access.server"

export default async function VenuePaymentSettingsRoute() {
  await requireVenueWorkspace()
  return <PaymentSettingsPage />
}
