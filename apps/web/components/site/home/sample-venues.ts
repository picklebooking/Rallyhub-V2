/** Sample venues used only to give the hero filter chips a live match count. Not real listings. */
export const FILTER_OPTIONS = [
  "Indoor",
  "Covered",
  "Lights",
  "24 hours",
] as const

export type VenueFilter = (typeof FILTER_OPTIONS)[number]

export type SampleVenue = {
  name: string
  city: string
  tags: readonly VenueFilter[]
}

export const SAMPLE_VENUES: readonly SampleVenue[] = [
  { name: "Harbor Pickle Club", city: "Cebu City", tags: ["Indoor", "Lights"] },
  { name: "Lahug Courts", city: "Cebu City", tags: ["Covered"] },
  {
    name: "Mactan Paddle House",
    city: "Lapu-Lapu",
    tags: ["Indoor", "Lights", "24 hours"],
  },
  { name: "Banilad Court Yard", city: "Mandaue", tags: ["Lights"] },
]
