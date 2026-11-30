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
  timezone?: string
  phone?: string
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
