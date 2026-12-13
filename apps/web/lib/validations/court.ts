import { z } from "zod"
import type { CourtInput, CourtResponse } from "@workspace/shared"

import { normalizeRate, RATE, rateMessage } from "./payment-settings.ts"

const COURT_NAME_MAX = 40

const optionalRate = z
  .string()
  .trim()
  .refine((value) => value === "" || RATE.test(value), rateMessage)

const courtFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Enter a court name")
      .max(COURT_NAME_MAX, `Use ${COURT_NAME_MAX} characters or fewer`),
    placement: z.enum(["", "INDOOR", "OUTDOOR"]),
    isPremium: z.boolean(),
    hourlyRate: optionalRate,
    eveningRate: optionalRate,
  })
  .superRefine((values, ctx) => {
    if (values.isPremium && values.eveningRate && !values.hourlyRate)
      ctx.addIssue({
        code: "custom",
        path: ["hourlyRate"],
        message: "Set the day rate before an evening rate.",
      })
  })

type CourtFormValues = z.infer<typeof courtFormSchema>

type SavedCourt = Pick<
  CourtResponse,
  "name" | "placement" | "isPremium" | "hourlyRate" | "eveningRate"
>

function courtDefaults(court?: SavedCourt | null): CourtFormValues {
  return {
    name: court?.name ?? "",
    placement: court?.placement ?? "",
    isPremium: court?.isPremium ?? false,
    hourlyRate: court?.hourlyRate ?? "",
    eveningRate: court?.eveningRate ?? "",
  }
}

/** Only premium courts send rates of their own. */
function toCourtInput(values: CourtFormValues): CourtInput & { name: string } {
  const rate = (value: string) =>
    values.isPremium && value ? normalizeRate(value) : null
  return {
    name: values.name,
    placement: values.placement || null,
    isPremium: values.isPremium,
    hourlyRate: rate(values.hourlyRate),
    eveningRate: rate(values.eveningRate),
  }
}

export { COURT_NAME_MAX, courtDefaults, courtFormSchema, toCourtInput }
export type { CourtFormValues }
