import { z } from "zod"

export const venueSettingsSchema = z.object({
  name: z.string().trim().min(2, "Enter a venue name."),
  description: z
    .string()
    .trim()
    .max(2000, "Keep the description under 2,000 characters."),
  address: z.string().trim().max(300),
  city: z.string().trim().max(100),
  phone: z.string().trim().max(50),
  email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
  website: z.union([
    z.literal(""),
    z.url("Enter a full URL, including https://."),
  ]),
})

export type VenueSettingsValues = z.infer<typeof venueSettingsSchema>
