import { z } from "zod"

export const venueSettingsSchema = z
  .object({
    name: z.string().trim().min(2, "Enter a venue name."),
    description: z
      .string()
      .trim()
      .max(2000, "Keep the description under 2,000 characters."),
    address: z.string().trim().max(300),
    city: z.string().trim().max(100),
    latitude: z
      .number()
      .min(-90, "Use a latitude from -90 to 90.")
      .max(90, "Use a latitude from -90 to 90.")
      .nullable(),
    longitude: z
      .number()
      .min(-180, "Use a longitude from -180 to 180.")
      .max(180, "Use a longitude from -180 to 180.")
      .nullable(),
    amenities: z
      .array(
        z
          .string()
          .trim()
          .min(1, "Enter an amenity.")
          .max(40, "Use 40 characters or fewer.")
      )
      .max(20, "Choose up to 20 amenities."),
    phone: z.string().trim().max(50),
    email: z.union([z.literal(""), z.email("Enter a valid email address.")]),
    website: z.union([
      z.literal(""),
      z.url("Enter a full URL, including https://."),
    ]),
  })
  .superRefine((values, context) => {
    if ((values.latitude === null) !== (values.longitude === null)) {
      context.addIssue({
        code: "custom",
        path: [values.latitude === null ? "latitude" : "longitude"],
        message: "Enter both coordinates, or remove the pin.",
      })
    }
  })

export type VenueSettingsValues = z.infer<typeof venueSettingsSchema>
