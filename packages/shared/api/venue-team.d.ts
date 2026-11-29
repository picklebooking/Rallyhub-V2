export type VenueTeamMember = {
  id: string
  name: string | null
  email: string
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
