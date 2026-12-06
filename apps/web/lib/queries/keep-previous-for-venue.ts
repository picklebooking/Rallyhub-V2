/**
 * `placeholderData` for venue-scoped queries that keep the old rows on screen
 * while the next date range or page loads.
 *
 * Plain `keepPreviousData` also carries rows across a venue switch, so venue
 * A's bookings would show under venue B until the new request lands. This
 * only keeps the previous data when it belongs to the same venue.
 *
 * Every venue-scoped key puts the venue id second, e.g.
 * `["venue-schedule", venueId, ...]` (see `venueKeys`).
 */
export function keepPreviousForVenue<TData>(venueId: string | undefined) {
  return (
    previousData: TData | undefined,
    previousQuery: { queryKey: readonly unknown[] } | undefined
  ): TData | undefined =>
    venueId !== undefined && previousQuery?.queryKey[1] === venueId
      ? previousData
      : undefined
}
