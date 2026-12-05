import { z } from "zod"
import type { ActivityCategory } from "@workspace/shared"

const CATEGORIES = [
  "BOOKINGS",
  "PAYMENTS",
  "TEAM",
  "VENUE",
  "OPEN_PLAY",
  "SYSTEM",
] as const satisfies readonly ActivityCategory[]

const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  BOOKINGS: "Bookings",
  PAYMENTS: "Payments",
  TEAM: "Team and access",
  VENUE: "Venue setup",
  OPEN_PLAY: "Open play",
  SYSTEM: "System",
}

const optionalUuid = z.string().uuid().optional()

const activityFiltersSchema = z
  .object({
    /** Local calendar dates, YYYY-MM-DD, from the date inputs. */
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    category: z.enum(CATEGORIES).optional(),
    venueId: optionalUuid,
    // Better Auth user ids are not UUIDs.
    actorId: z.string().min(1).max(64).optional(),
    /** Only ever `true` or absent, so "no filters" stays an empty object. */
    includeArchived: z.literal(true).optional(),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, {
    message: "The start date must be on or before the end date.",
    path: ["to"],
  })

type ActivityFilters = z.infer<typeof activityFiltersSchema>

/** Local start of `from` and local end of `to`, as ISO instants for the API. */
function toApiRange(filters: Pick<ActivityFilters, "from" | "to">): {
  from?: string
  to?: string
} {
  return {
    from: filters.from
      ? new Date(`${filters.from}T00:00:00`).toISOString()
      : undefined,
    to: filters.to
      ? new Date(`${filters.to}T23:59:59.999`).toISOString()
      : undefined,
  }
}

export { activityFiltersSchema, CATEGORIES, CATEGORY_LABEL, toApiRange }
export type { ActivityFilters }
