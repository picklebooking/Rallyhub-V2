import type { CourtSetting, VenuePaymentMode, Weekday } from "./venues"

export type OwnerInviteStatus = "UNUSED" | "EXPIRED" | "REVOKED" | "REDEEMED"

export type CreateOwnerInviteRequest = {
  email?: string
  note?: string
  expiresInDays?: number
}

export type CreateOwnerInviteResponse = {
  id: string
  token: string
  path: string
  expiresAt: string
}

export type OwnerInviteSummary = {
  id: string
  email: string | null
  note: string | null
  status: OwnerInviteStatus
  createdAt: string
  expiresAt: string
  redeemedAt: string | null
  createdBy: { name: string; email: string }
  tenant: { id: string; name: string } | null
}

export type ListOwnerInvitesResponse = { invites: OwnerInviteSummary[] }

export type PreviewOwnerInviteRequest = { token: string }
export type PreviewOwnerInviteResponse = { emailLocked: boolean }

export type RedeemOwnerInviteRequest = {
  token: string
  businessName: string
  venueName: string
  slug: string
  city?: string
  address?: string
  email?: string
  description?: string
  timezone?: string
  phone?: string
  courtSetting?: CourtSetting
  amenities?: string[]
  latitude?: number
  longitude?: number
  facebookUrl?: string
  instagramUrl?: string
  termsAccepted?: boolean
  operatingDays?: Weekday[]
  /** Optional so older clients keep working; the onboarding form always sends them. */
  courtCount?: number
  /** "HH:MM" on :00 or :30. closesAt "00:00" means midnight. Applied to every weekday. */
  hours?: { opensAt: string; closesAt: string }
  rates?: {
    hourlyRate: string
    eveningRate?: string | null
    eveningStartsAtMinute?: number
  }
  paymentMode?: VenuePaymentMode
}

export type RedeemOwnerInviteResponse = {
  tenantId: string
  venue: { id: string; slug: string; name: string }
}

export type OwnerInviteErrorCode =
  | "INVALID_INPUT"
  | "INVITE_INVALID"
  | "INVITE_EXPIRED"
  | "INVITE_REVOKED"
  | "INVITE_USED"
  | "INVITE_EMAIL_MISMATCH"
  | "SLUG_TAKEN"
  | "BUSY"
