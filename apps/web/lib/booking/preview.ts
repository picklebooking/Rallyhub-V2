/** Preview/gallery fixture only. Public venue browsing uses the API. Removed from checkout in Task 11. */
/**
 * The booking confirmation is a demo until the reserve flow exists. It is on
 * only when NEXT_PUBLIC_BOOKING_PREVIEW is exactly "true".
 */
export function isBookingPreviewEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BOOKING_PREVIEW === "true"
}
