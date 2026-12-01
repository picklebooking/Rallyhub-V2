export const venueKeys = {
  managed: ["managed-venues"] as const,
  publicList: ["public-venues"] as const,
  publicDetail: ["public-venue"] as const,
  availability: ["venue-availability"] as const,
  detail: (id: string) => ["venue-detail", id] as const,
  images: (id: string) => ["venue-images", id] as const,
  courts: (id: string) => ["venue-courts", id] as const,
  closures: (id: string) => ["venue-closures", id] as const,
  bookingSettings: (id: string) => ["booking-settings", id] as const,
  paymentSettings: (id: string) => ["payment-settings", id] as const,
  dashboard: (id: string) => ["venue-dashboard", id] as const,
  schedule: (id: string) => ["venue-schedule", id] as const,
}
