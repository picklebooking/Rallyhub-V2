/** Sample venues behind the hero filter chips and the venues rail. Not real listings. */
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
  courts: number
  /** Opening hours as plain text. */
  hours: string
  /** Start hours (24h clock) shown as "Open tonight" chips. */
  tonight: readonly number[]
  /** Starting hourly rate in PHP. */
  fromPrice: number
  /** Which court theme token colours the venue art (court-1 to court-5). */
  tone: 1 | 2 | 3 | 4 | 5
}

export const SAMPLE_VENUES: readonly SampleVenue[] = [
  {
    name: "Harbor Pickle Club",
    city: "Cebu City",
    tags: ["Indoor", "Lights"],
    courts: 6,
    hours: "6 AM to 11 PM",
    tonight: [18, 19, 20],
    fromPrice: 350,
    tone: 1,
  },
  {
    name: "Lahug Courts",
    city: "Cebu City",
    tags: ["Covered"],
    courts: 4,
    hours: "7 AM to 10 PM",
    tonight: [17, 19],
    fromPrice: 300,
    tone: 2,
  },
  {
    name: "Mactan Paddle House",
    city: "Lapu-Lapu",
    tags: ["Indoor", "Lights", "24 hours"],
    courts: 8,
    hours: "Open 24 hours",
    tonight: [20, 21, 22],
    fromPrice: 400,
    tone: 3,
  },
  {
    name: "Banilad Court Yard",
    city: "Mandaue",
    tags: ["Lights"],
    courts: 3,
    hours: "6 AM to 10 PM",
    tonight: [18, 20],
    fromPrice: 250,
    tone: 4,
  },
]

/** City names with the number of sample venues in each, most venues first. */
export function sampleCityCounts(): [string, number][] {
  const counts = new Map<string, number>()
  for (const venue of SAMPLE_VENUES) {
    counts.set(venue.city, (counts.get(venue.city) ?? 0) + 1)
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

/** "18" becomes "6 PM". */
export function formatHour(hour: number): string {
  const suffix = hour >= 12 ? "PM" : "AM"
  return `${hour % 12 === 0 ? 12 : hour % 12} ${suffix}`
}
