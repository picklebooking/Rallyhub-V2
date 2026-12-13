import type { VenueStatus } from "./venues"
import type {
  ReservationEquipmentLine,
  ReservationEquipmentRequest,
} from "./equipment"

export type ReservationStatus =
  | "AWAITING_PAYMENT"
  | "PAYMENT_SUBMITTED"
  | "CONFIRMED"
  | "CANCELLED"
  | "EXPIRED"
export type ReservationItemRequest = {
  courtId: string
  start: string
  durationHours: number
} // start = ISO instant with offset
export type CreateReservationRequest = {
  items: ReservationItemRequest[]
  openPlay?: { capacity?: number; isPublic?: boolean }
  /** Optional rentals for the whole reservation. Prices are set by the server. */
  equipment?: ReservationEquipmentRequest[]
}
export type CreateManualReservationRequest = {
  courtId: string
  start: string
  durationHours: number
  guestName: string
  guestPhone?: string
  paidAtCounter: boolean
}
export type ReservationItem = {
  bookingId: string
  courtId: string
  courtName: string
  start: string
  end: string
  durationHours: number
  price: string
}
export type ReservationResponse = {
  id: string
  reference: string
  status: ReservationStatus
  venue: {
    id: string
    slug: string
    timezone: string
    name: string
    phone: string | null
    email: string | null
  }
  items: ReservationItem[]
  equipment: ReservationEquipmentLine[]
  /** Court prices plus the equipment subtotal. */
  total: string
  holdExpiresAt: string | null
  qrUrl: string | null
  proof: { referenceNumber: string | null; hasReceipt: boolean }
  rejectionReason: string | null
  submittedAt: string | null
  confirmedAt: string | null
  openPlay: { bookingId: string; joinToken: string } | null
}
export type PlayerReservationSummary = {
  reference: string
  status: ReservationStatus
  venue: { id: string; name: string; slug: string; timezone: string }
  items: ReservationItem[]
  equipment: ReservationEquipmentLine[]
  total: string
  holdExpiresAt: string | null
}
export type MyReservationsResponse = {
  reservations: PlayerReservationSummary[]
}
export type AttachProofRequest = {
  referenceNumber?: string
  receiptKey?: string
}
export type ProofUploadUrlRequest = {
  contentType: "image/jpeg" | "image/png" | "image/webp"
  sizeBytes: number
}
export type UploadUrlResponse = {
  uploadUrl: string
  key: string
  expiresInSeconds: number
}
export type DownloadUrlResponse = { url: string; expiresInSeconds: number }
export type RejectReservationRequest = { reason?: string }
export type ReservationErrorCode =
  | "BOOKINGS_PAUSED"
  | "SLOT_TAKEN"
  | "SLOT_TAKEN_AFTER_EXPIRY"
  | "BUSY"
  | "VENUE_NOT_READY"
  | "RULE_VIOLATION"
  | "INVALID_TRANSITION"
  | "OVERLAPPING_ITEMS"
  | "PROOF_INVALID"
  | "TOO_MANY_HOLDS"
  | "EMAIL_NOT_VERIFIED"
  | "EQUIPMENT_UNAVAILABLE"
  | "EQUIPMENT_DISABLED"
export type ReservationErrorBody = {
  statusCode: number
  message: string
  code: ReservationErrorCode
  courtId?: string
  start?: string
  /** Present on EQUIPMENT_UNAVAILABLE: the item to fix. */
  equipmentId?: string
  venue?: { name: string; phone: string | null; email: string | null } // present on SLOT_TAKEN_AFTER_EXPIRY
}
export type ManagedVenue = {
  id: string
  slug: string
  name: string
  tenantId: string
  status: VenueStatus
}
export type ManagedVenuesResponse = { venues: ManagedVenue[] }
export type ListVenueReservationsQuery = {
  courtId?: string
  completed?: boolean
  status?: ReservationStatus
  /** Inclusive venue-local date; matches an item's start date. */
  from?: string
  /** Inclusive venue-local date; matches an item's start date. */
  to?: string
  /** Case-insensitive contains search over reference, player name and email. */
  q?: string
  page?: number
  pageSize?: number
}
export type ExportVenueReservationsQuery = Omit<ListVenueReservationsQuery, "page" | "pageSize">
export type ListVenueReservationsResponse = {
  reservations: (ReservationResponse & {
    player: { id: string; email: string; name: string | null }
    source: "ONLINE" | "MANUAL"
    guestPhone: string | null
    /** Free venue allocation; payment is not owed. */
    isVenueHosted?: boolean
    isPaid: boolean
    needsProof: boolean
  })[]
  total: number
  page: number
  pageSize: number
}
