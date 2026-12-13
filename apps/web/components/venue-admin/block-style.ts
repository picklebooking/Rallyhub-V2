import type { BlockStyleKey } from "@/lib/venue-admin/dashboard-view"

/** Booking-status wording shared by schedule views. */
const STATUS_TEXT: Record<BlockStyleKey, string> = {
  confirmed: "Confirmed",
  submitted: "To verify",
  unpaid: "Unpaid",
}

export { STATUS_TEXT }
