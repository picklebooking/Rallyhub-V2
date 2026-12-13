export type CourtStatus = "ACTIVE" | "MAINTENANCE" | "INACTIVE"

export type CourtPlacement = "INDOOR" | "OUTDOOR"

export type CourtInput = {
  name?: string
  status?: CourtStatus
  placement?: CourtPlacement | null
  isPremium?: boolean
  /** Premium courts only; null charges the venue's rate. */
  hourlyRate?: string | null
  eveningRate?: string | null
}

export type CourtResponse = {
  id: string
  venueId: string
  name: string
  status: CourtStatus
  placement: CourtPlacement | null
  isPremium: boolean
  hourlyRate: string | null
  eveningRate: string | null
  createdAt: string
  updatedAt: string
}

export type GetAllCourtsResponse = {
  courts: CourtResponse[]
}
