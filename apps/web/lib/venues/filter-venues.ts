export type VenueFilters = { query: string; area: string | null; types: string[]; amenities: string[] }

type FilterableVenue = { name: string; area: string; courtTypes: string[]; amenities: string[] }

export const EMPTY_VENUE_FILTERS: VenueFilters = { query: "", area: null, types: [], amenities: [] }

export function filterVenues<T extends FilterableVenue>(venues: T[], filters: VenueFilters): T[] {
  const query = filters.query.trim().toLowerCase()
  return venues.filter((venue) => {
    if (query && !venue.name.toLowerCase().includes(query) && !venue.area.toLowerCase().includes(query)) return false
    if (filters.area !== null && venue.area !== filters.area) return false
    if (!filters.types.every((type) => venue.courtTypes.includes(type))) return false
    if (!filters.amenities.every((amenity) => venue.amenities.includes(amenity))) return false
    return true
  })
}

export function parseVenueFilters(params: URLSearchParams): VenueFilters {
  return {
    query: params.get("q") ?? "",
    area: params.get("area"),
    types: params.getAll("type"),
    amenities: params.getAll("amenity"),
  }
}

export function serializeVenueFilters(filters: VenueFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.query.trim()) params.set("q", filters.query.trim())
  if (filters.area) params.set("area", filters.area)
  for (const type of filters.types) params.append("type", type)
  for (const amenity of filters.amenities) params.append("amenity", amenity)
  return params
}
