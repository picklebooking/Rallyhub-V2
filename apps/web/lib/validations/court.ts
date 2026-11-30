import { z } from "zod"

const COURT_NAME_MAX = 40

const courtNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a court name")
    .max(COURT_NAME_MAX, `Use ${COURT_NAME_MAX} characters or fewer`),
})

type CourtNameValues = z.infer<typeof courtNameSchema>

export { COURT_NAME_MAX, courtNameSchema }
export type { CourtNameValues }
