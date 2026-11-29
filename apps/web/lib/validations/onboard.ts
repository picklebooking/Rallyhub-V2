import { z } from "zod"
import type { RedeemOwnerInviteRequest } from "@workspace/shared"

/** Mirrors the API's `isValidSlug`; the API stays the authority (it also holds the reserved list). */
const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/
const MIN_SLUG = 3
const MAX_SLUG = 63

const DEFAULT_TIMEZONE = "Asia/Manila"

function slugProblem(slug: string): string | null {
  if (slug.length < MIN_SLUG) return "Use at least 3 characters."
  if (slug.length > MAX_SLUG) return "Use 63 characters or fewer."
  if (!SLUG_PATTERN.test(slug))
    return "Use lowercase letters, numbers and hyphens, starting and ending with a letter or number."
  if (slug.includes("--")) return "Don't use two hyphens in a row."
  return null
}

/** Suggests a booking URL from a venue name: lowercase, hyphen-separated, trimmed to fit. */
function slugFromName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG)
    .replace(/-+$/g, "")
}

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `Enter your ${label}.`)
    .max(80, "Use 80 characters or fewer.")

const onboardSchema = z.object({
  businessName: name("business name"),
  venueName: name("venue name"),
  slug: z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      const problem = slugProblem(value)
      if (problem) ctx.addIssue({ code: "custom", message: problem })
    }),
  city: z.string().trim().max(80, "Use 80 characters or fewer."),
  phone: z.string().trim().max(32, "Use 32 characters or fewer."),
  timezone: z.string().min(1),
})

type OnboardValues = z.infer<typeof onboardSchema>

const onboardDefaults: OnboardValues = {
  businessName: "",
  venueName: "",
  slug: "",
  city: "",
  phone: "",
  timezone: DEFAULT_TIMEZONE,
}

/** Empty optional fields are omitted so the API applies its own defaults. */
function toRedeemRequest(
  token: string,
  values: OnboardValues
): RedeemOwnerInviteRequest {
  const parsed = onboardSchema.parse(values)
  return {
    token,
    businessName: parsed.businessName,
    venueName: parsed.venueName,
    slug: parsed.slug,
    timezone: parsed.timezone,
    ...(parsed.city ? { city: parsed.city } : {}),
    ...(parsed.phone ? { phone: parsed.phone } : {}),
  }
}

export {
  DEFAULT_TIMEZONE,
  onboardDefaults,
  onboardSchema,
  slugFromName,
  slugProblem,
  toRedeemRequest,
}
export type { OnboardValues }
