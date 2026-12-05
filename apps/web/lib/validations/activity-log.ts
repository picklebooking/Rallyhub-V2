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

type DiffRow = { field: string; before: string; after: string }

function show(value: unknown): string {
  if (value === undefined || value === null) return "—"
  return typeof value === "string" ? value : JSON.stringify(value)
}

/** One row per changed field; created and removed entries show a dash on one side. */
function diffRows(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null
): DiffRow[] {
  const fields = [
    ...new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]),
  ]
  return fields.map((field) => ({
    field,
    before: show(before?.[field]),
    after: show(after?.[field]),
  }))
}

export {
  activityFiltersSchema,
  CATEGORIES,
  CATEGORY_LABEL,
  diffRows,
  toApiRange,
}
export type { ActivityFilters, DiffRow }
