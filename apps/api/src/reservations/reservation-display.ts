/** Hosted games are free court allocations, never an unpaid walk-in balance. */
export function reservationDisplay(row: {
  user: { name: string } | null;
  guestName: string | null;
  bookings: { isVenueHosted: boolean; isPaid: boolean }[];
}): { name: string; isPaid: boolean; isVenueHosted: boolean } {
  const isVenueHosted = row.bookings.some((b) => b.isVenueHosted);
  return {
    name: isVenueHosted
      ? 'Venue-hosted Open Play'
      : (row.user?.name ?? row.guestName ?? 'Walk-in'),
    isPaid:
      isVenueHosted ||
      (row.bookings.length > 0 && row.bookings.every((b) => b.isPaid)),
    isVenueHosted,
  };
}
