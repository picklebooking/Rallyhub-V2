/** Venue-admin reservation URLs. The API is versioned; axios adds no prefix. */
const venueBase = (venueId: string): string =>
  `/v1/venues/${encodeURIComponent(venueId)}`

const manualReservationPath = (venueId: string): string =>
  `${venueBase(venueId)}/reservations/manual`

const exportReservationsPath = (venueId: string): string =>
  `${venueBase(venueId)}/reservations/export`

const schedulePath = (venueId: string): string =>
  `${venueBase(venueId)}/schedule`

/** `includeCancelled` is sent only when true, so the default request is unchanged. */
function scheduleParams(
  from: string,
  to: string,
  includeCancelled?: boolean
): { from: string; to: string; includeCancelled?: true } {
  return { from, to, ...(includeCancelled ? { includeCancelled: true } : {}) }
}

/** File name from a Content-Disposition header, or the fallback. */
function filenameFromDisposition(
  header: string | null | undefined,
  fallback: string
): string {
  const match = header ? /filename="?([^";]+)"?/i.exec(header) : null
  return match?.[1] ?? fallback
}

export {
  exportReservationsPath,
  filenameFromDisposition,
  manualReservationPath,
  scheduleParams,
  schedulePath,
}
