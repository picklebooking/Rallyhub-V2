export type ActivityActorRole = "OWNER" | "STAFF" | "PLATFORM_ADMIN" | "SYSTEM"

export type ActivityCategory =
  | "BOOKINGS"
  | "PAYMENTS"
  | "TEAM"
  | "VENUE"
  | "OPEN_PLAY"
  | "SYSTEM"

export type ActivityLogEntry = {
  id: string
  /** Monotonic sequence as a decimal string (bigint-safe). Also the page cursor. */
  seq: string
  tenantId: string | null
  venueId: string | null
  actorId: string | null
  actorName: string
  actorEmail: string | null
  actorRole: ActivityActorRole
  action: string
  /** Human label for `action`, from the server catalog. */
  actionLabel: string
  category: ActivityCategory | null
  entityType: string
  entityId: string | null
  entityLabel: string | null
  summary: string
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  metadata: Record<string, unknown> | null
  createdAt: string
}

export type ListActivityLogQuery = {
  venueId?: string
  actorId?: string
  action?: string
  category?: ActivityCategory
  entityType?: string
  /** ISO instants. */
  from?: string
  to?: string
  cursor?: string
  limit?: number
  includeArchived?: boolean
}

export type ListActivityLogResponse = {
  items: ActivityLogEntry[]
  nextCursor: string | null
}

export type ActivityLogFiltersResponse = {
  actors: { id: string; name: string }[]
  venues: { id: string; name: string }[]
}
