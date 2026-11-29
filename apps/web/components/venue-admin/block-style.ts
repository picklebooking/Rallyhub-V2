import type { BlockStyleKey } from "@/lib/venue-admin/dashboard-view"

/** Booking-status look shared by every schedule view. */
const BLOCK_CLASS: Record<BlockStyleKey, string> = {
  confirmed: "bg-primary text-primary-foreground",
  submitted:
    "border border-dashed border-primary bg-blue-soft text-blue-soft-foreground",
  unpaid: "bg-ball text-ball-foreground",
}

const STATUS_TEXT: Record<BlockStyleKey, string> = {
  confirmed: "Confirmed",
  submitted: "To verify",
  unpaid: "Unpaid",
}

const HATCH =
  "bg-[repeating-linear-gradient(135deg,var(--border)_0_4px,var(--surface-soft)_4px_8px)] text-muted-foreground"

export { BLOCK_CLASS, HATCH, STATUS_TEXT }
