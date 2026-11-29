export type VenueFilters = { query: string; area: string | null }

type FilterableVenue = { name: string; city: string | null }

export const EMPTY_VENUE_FILTERS: VenueFilters = { query: "", area: null }

export function filterVenues<T extends FilterableVenue>(
  venues: T[],
  filters: VenueFilters
): T[] {
  const query = filters.query.trim().toLowerCase()
  return venues.filter((venue) => {
    if (
      query &&
      !venue.name.toLowerCase().includes(query) &&
      !(venue.city ?? "").toLowerCase().includes(query)
    )
      return false
    if (filters.area !== null && venue.city !== filters.area) return false
    return true
  })
}

export function parseVenueFilters(params: URLSearchParams): VenueFilters {
  return {
    query: params.get("q") ?? "",
    area: params.get("area"),
  }
}

export function serializeVenueFilters(filters: VenueFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.query.trim()) params.set("q", filters.query.trim())
  if (filters.area) params.set("area", filters.area)
  return params
}
