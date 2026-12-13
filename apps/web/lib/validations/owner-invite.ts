import { z } from "zod"
import type { CreateOwnerInviteRequest } from "@workspace/shared"

export const EXPIRY_DAYS = ["7", "14", "30", "60"] as const

export const ownerInviteSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.union([z.literal(""), z.email("Enter a valid email address.")])),
  note: z.string().trim().max(500, "Keep the note to 500 characters or fewer."),
  expiresInDays: z.enum(EXPIRY_DAYS),
})

export type OwnerInviteValues = z.infer<typeof ownerInviteSchema>

export const ownerInviteDefaults: OwnerInviteValues = {
  email: "",
  note: "",
  expiresInDays: "14",
}

export function toCreateInviteRequest(
  values: OwnerInviteValues
): CreateOwnerInviteRequest {
  const normalized = ownerInviteSchema.parse(values)
  return {
    expiresInDays: Number(normalized.expiresInDays),
    ...(normalized.email ? { email: normalized.email } : {}),
    ...(normalized.note ? { note: normalized.note } : {}),
  }
}
