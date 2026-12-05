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

/**
 * A request made with `responseType: "blob"` gets its error body as a Blob
 * too, so the server's message is unreadable until it is parsed. Returns the
 * parsed JSON, or undefined when the body is not a JSON Blob.
 */
async function readBlobErrorBody(data: unknown): Promise<unknown> {
  if (!(data instanceof Blob)) return undefined
  try {
    return JSON.parse(await data.text())
  } catch {
    return undefined
  }
}

export {
  exportReservationsPath,
  readBlobErrorBody,
  filenameFromDisposition,
  manualReservationPath,
  scheduleParams,
  schedulePath,
}
