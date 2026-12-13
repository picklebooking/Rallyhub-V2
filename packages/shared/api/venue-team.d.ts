export type VenueTeamMember = {
  id: string
  name: string | null
  email: string
  /** Profile photo, e.g. from Google sign-in; null when the user has none. */
  imageUrl: string | null
  role: "OWNER" | "STAFF"
  scope: "TENANT" | "VENUE"
  canRemove: boolean
  canChangeRole: boolean
  isYou: boolean
}

export type VenueTeamResponse = {
  canManage: boolean
  members: VenueTeamMember[]
}

export type AddVenueTeamMemberRequest = {
  email: string
}

export type TeamRole = "OWNER" | "STAFF"

export type ChangeTeamRoleRequest = {
  role: TeamRole
}

export type TeamInviteSummary = {
  id: string
  email: string
  role: TeamRole
  createdAt: string
  expiresAt: string
  expired: boolean
}

export type ListTeamInvitesResponse = {
  invites: TeamInviteSummary[]
}

export type CreateTeamInviteRequest = {
  email: string
  role: TeamRole
}

/** Returned by create and resend. The token is shown once. */
export type CreateTeamInviteResponse = {
  invite: TeamInviteSummary
  token: string
  emailSent: boolean
}

export type TeamInviteTokenRequest = {
  token: string
}

export type PreviewTeamInviteResponse =
  | { status: "INVALID" }
  | {
      status: "OPEN" | "EXPIRED" | "REVOKED" | "ACCEPTED"
      venueName: string
      businessName: string
      role: TeamRole
      email: string
    }

export type AcceptTeamInviteResponse = {
  venueId: string
}
