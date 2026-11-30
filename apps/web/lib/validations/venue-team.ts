import { z } from "zod"

const teamEmailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter an email address.")
    .email("Enter a valid email address."),
})

type TeamEmailValues = z.infer<typeof teamEmailSchema>

export { teamEmailSchema }
export type { TeamEmailValues }
