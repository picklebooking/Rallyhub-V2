/** Preview/gallery fixture only. Public venue browsing uses the API. Removed from checkout in Task 11. */
/**
 * PLACEHOLDER DATA. Copied from components/venues/venue-directory.tsx until real
 * venue data is wired in. Prices, ratings and slots here are not real.
 */
export type SampleVenue = {
  id: string
  name: string
  area: string
  address: string
  rating: number
  reviewCount: number
  pricePerHour: number
  courtBadge: string
  /** Court types derived from courtBadge (Indoor, Covered, Outdoor). */
  courtTypes: string[]
  amenities: string[]
  todaysSlots: string[]
  image: string
  tone: 1 | 2 | 3 | 4 | 5
  /** Illustrated map pin position, percent of the map box (not real geo). */
  mapX: number
  mapY: number
}

export const SAMPLE_VENUES: SampleVenue[] = [
  {
    id: "the-baseline-club",
    name: "The Baseline Club",
    area: "IT Park & Lahug",
    address: "Jose Maria Del Mar St., IT Park, Cebu City",
    rating: 4.9,
    reviewCount: 380,
    pricePerHour: 800,
    courtBadge: "Indoor AC · 10 courts",
    courtTypes: ["Indoor"],
    amenities: ["High-power AC", "Pro shop on-site", "Locker & hot shower"],
    todaysSlots: ["5:00 PM", "6:30 PM", "8:00 PM"],
    image: "https://images.unsplash.com/photo-1778180883807-19962eda4d99?w=1200&q=80&auto=format&fit=crop",
    tone: 1,
    mapX: 22,
    mapY: 34,
  },
  {
    id: "dink-and-chill",
    name: "Dink & Chill",
    area: "Mandaue & Banilad",
    address: "A.S. Fortuna St., Mandaue City",
    rating: 4.8,
    reviewCount: 210,
    pricePerHour: 450,
    courtBadge: "Covered · 8 hardcourts",
    courtTypes: ["Covered"],
    amenities: ["Food park lounge", "500 lux lighting", "Free surface parking"],
    todaysSlots: ["6:00 PM", "7:30 PM", "9:00 PM"],
    image: "https://images.unsplash.com/photo-1617144520113-88ae706a86eb?w=1200&q=80&auto=format&fit=crop",
    tone: 2,
    mapX: 50,
    mapY: 8,
  },
  {
    id: "apex-racquet-center",
    name: "Apex Racquet Center",
    area: "Banilad",
    address: "Banilad Rd., near Gaisano Country Mall, Cebu City",
    rating: 4.9,
    reviewCount: 460,
    pricePerHour: 750,
    courtBadge: "Indoor buffered · 12 courts",
    courtTypes: ["Indoor"],
    amenities: ["Replay AI cameras", "Ball machine rental", "Certified coaching"],
    todaysSlots: ["4:30 PM", "7:00 PM", "9:30 PM"],
    image: "https://images.unsplash.com/photo-1761927055615-f59ae714385b?w=1200&q=80&auto=format&fit=crop",
    tone: 3,
    mapX: 40,
    mapY: 47,
  },
  {
    id: "mactan-dink-pavilion",
    name: "Mactan Dink Pavilion",
    area: "Mactan & Lapu-Lapu",
    address: "Airport Rd., Lapu-Lapu City",
    rating: 4.7,
    reviewCount: 140,
    pricePerHour: 400,
    courtBadge: "Weather-proof shaded · 6 courts",
    courtTypes: ["Covered"],
    amenities: ["HVLS ceiling fans", "Secure parking", "Beginner clinics"],
    todaysSlots: ["7:00 AM", "8:30 AM", "5:00 PM"],
    image: "https://images.unsplash.com/photo-1515017804404-92b19fdfe6ac?w=1200&q=80&auto=format&fit=crop",
    tone: 4,
    mapX: 16,
    mapY: 60,
  },
  {
    id: "ayala-smash-hub",
    name: "Ayala Smash Hub",
    area: "Cebu Business Park & Ayala",
    address: "Cardinal Rosales Ave., Cebu Business Park, Cebu City",
    rating: 4.9,
    reviewCount: 185,
    pricePerHour: 850,
    courtBadge: "Boutique indoor · 5 premium courts",
    courtTypes: ["Indoor"],
    amenities: ["Espresso bar", "Sauna & showers", "Demo paddle center"],
    todaysSlots: ["7:00 PM", "8:30 PM", "10:00 PM"],
    image: "https://images.unsplash.com/photo-1678734491865-d4dc8a5f5399?w=1200&q=80&auto=format&fit=crop",
    tone: 5,
    mapX: 44,
    mapY: 73,
  },
  {
    id: "srp-south-courts",
    name: "SRP South Courts",
    area: "South Road Properties",
    address: "South Road Properties, Talisay-Cebu Coastal Rd.",
    rating: 4.8,
    reviewCount: 95,
    pricePerHour: 500,
    courtBadge: "Lighted hardcourts · 8 outdoor courts",
    courtTypes: ["Outdoor"],
    amenities: ["Outdoor tournament spec", "Clubhouse café", "Ladder leagues"],
    todaysSlots: ["8:00 PM", "9:00 PM", "10:00 PM"],
    image: "https://images.unsplash.com/photo-1520733772731-e33af4616207?w=1200&q=80&auto=format&fit=crop",
    tone: 1,
    mapX: 38,
    mapY: 21,
  },
]
