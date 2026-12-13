import { z } from "zod"

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Tap a star to rate").max(5),
  tags: z.array(
    z.enum([
      "GOOD_LIGHTING",
      "FRIENDLY_STAFF",
      "GREAT_SURFACE",
      "EASY_PARKING",
      "CLEAN_RESTROOMS",
      "GETS_CROWDED",
    ])
  ),
  comment: z.string().trim().max(1000, "Keep it under 1,000 characters"),
})

export type ReviewFormValues = z.infer<typeof reviewSchema>
