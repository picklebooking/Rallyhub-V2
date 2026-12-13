type AmenityKind =
  | "parking"
  | "restroom"
  | "water"
  | "lockers"
  | "paddle"
  | "shop"
  | "seating"
  | "cafe"
  | "shower"
  | "wifi"
  | "lights"
  | "other"

// Owners type their own names, so match on whole words rather than the exact suggestion.
const PATTERNS: [AmenityKind, RegExp][] = [
  ["parking", /\bparking\b/],
  ["restroom", /\b(restrooms?|toilets?|comfort rooms?|cr)\b/],
  ["shower", /\bshowers?\b/],
  ["water", /\bwater\b/],
  ["lockers", /\blockers?\b/],
  ["paddle", /\bpaddles?\b/],
  ["shop", /\b(pro shop|shop|store)\b/],
  ["seating", /\b(seating|seats?|lounge|bleachers)\b/],
  ["cafe", /\b(cafe|café|canteen|snacks?|food)(?!\p{L})/u],
  ["wifi", /\bwi-?fi\b/],
  ["lights", /\b(lights?|lighting)\b/],
]

function amenityKind(name: string): AmenityKind {
  const text = name.toLowerCase()
  return PATTERNS.find(([, pattern]) => pattern.test(text))?.[0] ?? "other"
}

export { amenityKind }
export type { AmenityKind }
