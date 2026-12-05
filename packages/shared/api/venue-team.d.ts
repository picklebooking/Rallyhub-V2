export type VenueTeamMember = {
  id: string
  name: string | null
  email: string
  /** Profile photo, e.g. from Google sign-in; null when the user has none. */
  imageUrl: string | null
  role: "OWNER" | "STAFF"
  scope: "TENANT" | "VENUE"
  canRemove: boolean
  isYou: boolean
}

export type VenueTeamResponse = {
  canManage: boolean
  members: VenueTeamMember[]
}

export type AddVenueTeamMemberRequest = {
  email: string
}
