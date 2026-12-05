import { z } from "zod"
import type { CreateManualReservationRequest } from "@workspace/shared"

import { localInstant } from "../venue-admin/local-instant.ts"

const MAX_DURATION_HOURS = 24

const manualBookingSchema = z.object({
  courtId: z.string().min(1, "Choose a court."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date."),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a start time."),
  durationHours: z
    .number({ error: "Choose a duration." })
    .int("Use whole hours.")
    .min(1, "Book at least 1 hour.")
    .max(MAX_DURATION_HOURS, "That is too long."),
  guestName: z
    .string()
    .trim()
    .min(1, "Enter the guest's name.")
    .max(100, "Keep the name under 100 characters."),
  guestPhone: z
    .string()
    .trim()
    .max(32, "Keep the phone number under 32 characters."),
  paidAtCounter: z.boolean(),
})

type ManualBookingValues = z.infer<typeof manualBookingSchema>

const EMPTY_MANUAL_BOOKING: Omit<ManualBookingValues, "durationHours"> & {
  durationHours: number
} = {
  courtId: "",
  date: "",
  startTime: "",
  durationHours: 1,
  guestName: "",
  guestPhone: "",
  paidAtCounter: false,
}

/** False when the chosen date and time do not exist in the venue's zone (a DST gap). */
function isRealLocalTime(
  values: Pick<ManualBookingValues, "date" | "startTime">,
  timezone: string
): boolean {
  return localInstant(values.date, values.startTime, timezone) !== null
}

/**
 * Builds the API body: the start is the venue-local wall time with the venue's
 * offset. Check `isRealLocalTime` first; this throws for a time in a DST gap.
 */
function toManualBookingRequest(
  values: ManualBookingValues,
  timezone: string
): CreateManualReservationRequest {
  const guestPhone = values.guestPhone.trim()
  const start = localInstant(values.date, values.startTime, timezone)
  if (start === null)
    throw new RangeError("That time does not exist in the venue's time zone.")
  return {
    courtId: values.courtId,
    start,
    durationHours: values.durationHours,
    guestName: values.guestName.trim(),
    ...(guestPhone ? { guestPhone } : {}),
    paidAtCounter: values.paidAtCounter,
  }
}

export {
  EMPTY_MANUAL_BOOKING,
  isRealLocalTime,
  MAX_DURATION_HOURS,
  manualBookingSchema,
  toManualBookingRequest,
}
export type { ManualBookingValues }
