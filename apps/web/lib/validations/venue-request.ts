import { z } from "zod"
import type { CreateVenueRequestRequest } from "@workspace/shared"

const required = (message: string, max: number) =>
  z.string().trim().min(1, message).max(max, `Use ${max} characters or fewer.`)

const venueRequestSchema = z.object({
  venueName: required("Enter your venue's name.", 120),
  city: required("Enter your city.", 80),
  courtCount: z
    .string()
    .trim()
    .regex(/^([1-9]\d?|100)$/, "Enter a number from 1 to 100."),
  socialPage: required("Add your Facebook or Instagram page.", 200),
  contactName: required("Enter your name.", 120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address.")),
  website: z.string(),
})

type VenueRequestValues = z.infer<typeof venueRequestSchema>

const venueRequestDefaults: VenueRequestValues = {
  venueName: "",
  city: "",
  courtCount: "",
  socialPage: "",
  contactName: "",
  email: "",
  website: "",
}

function toVenueRequest(values: VenueRequestValues): CreateVenueRequestRequest {
  return { ...values, courtCount: Number(values.courtCount) }
}

export { toVenueRequest, venueRequestDefaults, venueRequestSchema }
export type { VenueRequestValues }
