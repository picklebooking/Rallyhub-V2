/**
 * PLACEHOLDER DATA. Venue-detail copy for the public venue page (About, rules,
 * location, Open Play sessions). The Baseline Club entry is carried over from
 * the old components/venue-detail files; other venues fall back to the fields
 * on SAMPLE_VENUES. Nothing here is real. Hours and contact are omitted until
 * real data exists, and the page hides those rows when they are missing.
 */
import type { SampleVenue } from "./sample-venues"

export type VenueOpenPlaySession = {
  /** Short day label for the desktop card, upper case. */
  day: string
  /** Long day label for the phone card. */
  dayLabel: string
  time: string
  timeLong: string
  level: string
  court: string
  duration: string
  spotsLeft: number
  capacity: number
}

export type VenueHoursRow = { days: string; hours: string; today?: boolean }

export type VenueDetails = {
  description?: string
  amenities: string[]
  rules: string[]
  address: string
  gettingThere?: string
  hours?: VenueHoursRow[]
  phone?: string
  instagramUrl?: string
}

export const SAMPLE_OPEN_PLAY_SESSIONS: VenueOpenPlaySession[] = [
  { day: "TODAY", dayLabel: "Today", time: "6 PM", timeLong: "6:00 PM", level: "Beginner", court: "Court 3", duration: "2 hrs", spotsLeft: 4, capacity: 8 },
  { day: "TODAY", dayLabel: "Today", time: "7 PM", timeLong: "7:00 PM", level: "Intermediate", court: "Court 3", duration: "2 hrs", spotsLeft: 2, capacity: 8 },
  { day: "SUN", dayLabel: "Sunday", time: "9 AM", timeLong: "9:00 AM", level: "All levels", court: "Court 5", duration: "2 hrs", spotsLeft: 6, capacity: 8 },
]

const DETAILS_BY_VENUE_ID: Record<string, VenueDetails> = {
  "the-baseline-club": {
    description:
      "Ten indoor courts on an Acrytech tournament surface with 8mm multi-layer cushioning, 750 lux glare-free LED lighting and constant 23°C climate control, protected against Cebu humidity and rain.",
    amenities: [
      "Hot showers & lockers",
      "Reverse-osmosis water",
      "High-speed player WiFi",
      "Free guarded parking (4 hrs)",
      "Specialty matcha & coffee",
      "Pro shop stringing / grip",
      "AED & first aid station",
    ],
    // Sample rule; replace with the operator's real policy.
    rules: [
      "100% instant refund: cancel up to 4 hours before your court booking start time.",
      "Non-marking athletic court shoes required at all times.",
      "Outdoor running shoes with dirt tread are prohibited on cushioned courts.",
    ],
    address: "Jose Maria Del Mar St., IT Park, Cebu City",
    hours: [{ days: "Daily", hours: "6:00 AM – 12:00 AM" }],
    gettingThere: "8-minute walk north from Ayala Center Cebu along Cardinal Rosales Ave. Club entrance is on the ground level.",
  },
}

export function getVenueDetails(venue: SampleVenue): VenueDetails {
  const known = DETAILS_BY_VENUE_ID[venue.id]
  if (known) return known
  return { amenities: venue.amenities, rules: [], address: venue.address }
}
