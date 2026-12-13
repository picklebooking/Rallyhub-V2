import { z } from "zod"
import type { CreateHostedGameRequest } from "@workspace/shared"

import { localInstant } from "../venue-admin/local-instant.ts"

// Mirrors MAX_OPEN_PLAY_CAPACITY in the API; one seat would not be a game.
const MIN_SEATS = 2
const MAX_SEATS = 64

const hostedGameSchema = z.object({
  courtId: z.string().min(1, "Choose a court."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a start time."),
  durationHours: z.number().int().min(1, "Run at least 1 hour.").max(24),
  // A string while typing; converted when the request is built.
  capacity: z
    .string()
    .refine(
      (value) =>
        /^\d+$/.test(value) &&
        Number(value) >= MIN_SEATS &&
        Number(value) <= MAX_SEATS,
      `Use ${MIN_SEATS} to ${MAX_SEATS} seats.`
    ),
  isPublic: z.boolean(),
})

type HostedGameValues = z.infer<typeof hostedGameSchema>

/** Throws for a time that does not exist in the venue's zone (a DST gap). */
function toHostedGameRequest(
  values: HostedGameValues,
  timezone: string
): CreateHostedGameRequest {
  const start = localInstant(values.date, values.startTime, timezone)
  if (start === null)
    throw new RangeError("That time does not exist in the venue's time zone.")
  return {
    courtId: values.courtId,
    start,
    durationHours: values.durationHours,
    capacity: Number(values.capacity),
    isPublic: values.isPublic,
  }
}

export { hostedGameSchema, MAX_SEATS, MIN_SEATS, toHostedGameRequest }
export type { HostedGameValues }
