import { z } from "zod"

const teamInviteSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter an email address.")
    .email("Enter a valid email address."),
  role: z.enum(["STAFF", "OWNER"]),
})

type TeamInviteValues = z.infer<typeof teamInviteSchema>

export { teamInviteSchema }
export type { TeamInviteValues }
