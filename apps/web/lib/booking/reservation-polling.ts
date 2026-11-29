import type { ReservationStatus } from "@workspace/shared"
/** No background or terminal-state polling; callers supply consecutive failed reads. */
export function pollInterval(
  status: ReservationStatus | undefined,
  consecutiveErrors: number
): number | false {
  return consecutiveErrors < 3 &&
    (status === "AWAITING_PAYMENT" || status === "PAYMENT_SUBMITTED")
    ? 30_000
    : false
}
