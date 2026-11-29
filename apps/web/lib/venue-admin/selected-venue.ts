/** The requested venue if the user manages it, otherwise the first one. */
function resolveVenueId(
  venues: readonly { id: string }[],
  requestedId: string | null | undefined
): string | undefined {
  if (requestedId && venues.some((venue) => venue.id === requestedId))
    return requestedId
  return venues[0]?.id
}

/** Keep the chosen venue in the URL only when there is a real choice to keep. */
function withVenueParam(
  href: string,
  venueId: string | undefined,
  venueCount: number
): string {
  if (!venueId || venueCount < 2) return href
  return `${href}${href.includes("?") ? "&" : "?"}venue=${encodeURIComponent(venueId)}`
}

export { resolveVenueId, withVenueParam }
