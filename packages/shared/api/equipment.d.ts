/** Money is a decimal string with two places, in PHP. */
export type EquipmentItem = {
  id: string
  venueId: string
  name: string
  description: string | null
  price: string
  /** Total units the venue owns. */
  quantity: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type SaveEquipmentRequest = {
  name: string
  description?: string | null
  /** Non-negative, at most two decimal places. */
  price: string
  quantity: number
  isActive: boolean
}

export type SetEquipmentActiveRequest = { isActive: boolean }

export type EquipmentStats = {
  /** Catalog items that are not archived. */
  totalItems: number
  /** Units on live or confirmed reservations that overlap today (venue-local). */
  unitsOutToday: number
  /** Equipment revenue on confirmed reservations starting this month (venue-local). */
  revenueThisMonth: string
}

export type VenueEquipmentResponse = {
  enabled: boolean
  items: EquipmentItem[]
  stats: EquipmentStats
}

export type SetEquipmentRentalRequest = { enabled: boolean }
export type EquipmentRentalSettingResponse = { enabled: boolean }

/** `removed` = hard-deleted (never rented); `archived` = kept for past bookings. */
export type RemoveEquipmentResponse = { outcome: "removed" | "archived" }

export type PublicEquipmentQuery = {
  /** ISO instants bounding the player's cart; both or neither. */
  start?: string
  end?: string
}

export type PublicEquipmentItem = {
  id: string
  name: string
  description: string | null
  price: string
  /** Units free for the requested window (or total stock when no window is given). */
  available: number
}

export type PublicEquipmentResponse = {
  enabled: boolean
  items: PublicEquipmentItem[]
}

export type ReservationEquipmentRequest = {
  equipmentId: string
  quantity: number
}

export type ReservationEquipmentLine = {
  equipmentId: string
  name: string
  unitPrice: string
  quantity: number
  subtotal: string
}
