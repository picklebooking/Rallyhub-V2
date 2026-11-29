import type { OpenPlayListing } from "@workspace/shared"

/**
 * Placeholder games shown on the home page only while there are no real Open Play
 * listings. They are always labeled "Sample" in the UI (PRODUCT.md: no invented proof).
 */
function sampleListings(): OpenPlayListing[] {
  const at = (days: number, hour: number) => {
    const d = new Date()
    d.setDate(d.getDate() + days)
    d.setHours(hour, 0, 0, 0)
    return d.toISOString()
  }
  const make = (
    id: string,
    days: number,
    hour: number,
    venue: string,
    city: string,
    court: string,
    capacity: number,
    seats: number
  ): OpenPlayListing => ({
    id: `sample-${id}`,
    startsAt: at(days, hour),
    venue: { id: `sample-${id}`, name: venue, slug: "", city, timezone: "Asia/Manila" },
    court: { id: `sample-${id}`, name: court },
    capacity,
    confirmedSeats: seats,
    isFull: seats >= capacity,
  })
  return [
    make("a", 0, 19, "Harbor Pickle Club", "Cebu City", "Court 2", 4, 2),
    make("b", 1, 9, "Lahug Courts", "Cebu City", "Court 1", 4, 3),
    make("c", 2, 16, "Mactan Paddle House", "Lapu-Lapu", "Court 3", 8, 5),
  ]
}

export { sampleListings }
