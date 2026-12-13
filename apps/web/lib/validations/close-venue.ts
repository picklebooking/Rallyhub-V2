import { z } from "zod"

/** Closing is permanent, so the owner retypes the venue name. */
function closeVenueSchema(venueName: string) {
  return z.object({
    confirmName: z
      .string()
      .trim()
      .refine((value) => value === venueName.trim(), "Type the venue name."),
  })
}

type CloseVenueValues = { confirmName: string }

export { closeVenueSchema }
export type { CloseVenueValues }
