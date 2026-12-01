import type { FieldPath } from "react-hook-form"
import { z } from "zod"
import type {
  CourtSetting,
  RedeemOwnerInviteRequest,
  VenuePaymentMode,
  Weekday,
} from "@workspace/shared"

import { normalizeRate, RATE, rateMessage } from "./payment-settings.ts"
import { MAX_RECEIPT_BYTES, RECEIPT_IMAGE_TYPES } from "./reservation-proof.ts"

/**
 * Mirrors the API's `getSlugValidationError` (apps/api/src/venues/venue-slug.utils.ts)
 * so the browser catches mistakes early. The API stays the authority: keep this
 * list in step with its RESERVED_SLUGS, and the API still rejects anything missed.
 */
const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/
const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "rallyhub-two",
  "www",
  "app",
  "api",
  "admin",
  "mail",
  "smtp",
  "ftp",
  "cdn",
  "assets",
  "static",
  "docs",
  "help",
  "support",
  "billing",
  "status",
  "blog",
  "staging",
  "dev",
  "test",
  "demo",
  "sandbox",
])
const MIN_SLUG = 3
const MAX_SLUG = 63

const DEFAULT_TIMEZONE = "Asia/Manila"
const MIN_COURTS = 1
const MAX_COURTS = 12
/** 17:00, the same default the payment settings use. */
const DEFAULT_EVENING_START_MINUTE = 17 * 60

const PAYMENT_MODES = [
  "MANUAL_QR",
  "PAYMONGO",
] as const satisfies readonly VenuePaymentMode[]

/**
 * PayMongo checkout is not live yet. Flip this to let owners pick it during
 * onboarding; until then every new venue is sent as MANUAL_QR.
 */
const PAYMONGO_AVAILABLE = false

const STEP_KEYS = [
  "venue",
  "details",
  "courts",
  "rates",
  "payment",
  "review",
] as const
type OnboardStepKey = (typeof STEP_KEYS)[number]
/** Every step is its own form section, so `trigger("<step>")` checks just that step. */
type OnboardSectionKey = OnboardStepKey

const COURT_SETTINGS = [
  "INDOOR",
  "OUTDOOR",
  "BOTH",
] as const satisfies readonly CourtSetting[]
const MAX_AMENITIES = 20
const MAX_AMENITY_LENGTH = 40
const MAX_DESCRIPTION = 500
/** Monday first, the way owners read a week. */
const WEEKDAYS = [
  "MONDAY",
  "TUESDAY",
  "WEDNESDAY",
  "THURSDAY",
  "FRIDAY",
  "SATURDAY",
  "SUNDAY",
] as const satisfies readonly Weekday[]

function slugProblem(slug: string): string | null {
  if (slug.length < MIN_SLUG) return "Use at least 3 characters."
  if (slug.length > MAX_SLUG) return "Use 63 characters or fewer."
  if (!SLUG_PATTERN.test(slug))
    return "Use lowercase letters, numbers and hyphens, starting and ending with a letter or number."
  if (slug.includes("--")) return "Don't use two hyphens in a row."
  if (RESERVED_SLUGS.has(slug))
    return "That booking link is reserved. Try another."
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

/** Same type and size rules as the payment settings QR and venue photo uploads. */
function imageFileProblem(file: File): string | null {
  if (!(RECEIPT_IMAGE_TYPES as readonly string[]).includes(file.type))
    return "Choose a JPEG, PNG or WebP image."
  if (file.size === 0 || file.size > MAX_RECEIPT_BYTES)
    return "Choose an image up to 5 MB."
  return null
}

const qrFileProblem = imageFileProblem

/** Whole hours only. 24 is midnight at the end of the day, sent as "00:00". */
function hourToTime(hour: number): string {
  return `${String(hour % 24).padStart(2, "0")}:00`
}

/** "6:00 AM"; 24 reads as midnight. */
function hourLabel(hour: number): string {
  if (hour === 24) return "12:00 AM (midnight)"
  const twelve = hour % 12 || 12
  return `${twelve}:00 ${hour < 12 ? "AM" : "PM"}`
}

/** Hours an evening rate can start: strictly inside the opening hours. */
function eveningStartHours(opensAt: number, closesAt: number): number[] {
  const hours: number[] = []
  for (let hour = opensAt + 1; hour < closesAt; hour += 1) hours.push(hour)
  return hours
}

const name = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `Enter your ${label}.`)
    .max(80, "Use 80 characters or fewer.")

const venueSchema = z.object({
  businessName: name("business name"),
  venueName: name("venue name"),
  slug: z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      const problem = slugProblem(value)
      if (problem) ctx.addIssue({ code: "custom", message: problem })
    }),
  // The codes drive the Region, Province and City selects; the city name is what the API stores.
  regionCode: z.string(),
  provinceCode: z.string(),
  cityCode: z.string(),
  city: z.string().trim().max(80, "Use 80 characters or fewer."),
  phone: z.string().trim().max(32, "Use 32 characters or fewer."),
  timezone: z.string().min(1),
  // Empty until the owner picks one, so a venue is never labelled by accident.
  courtSetting: z
    .enum(COURT_SETTINGS)
    .nullable()
    .superRefine((value, ctx) => {
      if (value === null)
        ctx.addIssue({
          code: "custom",
          message: "Choose indoor, outdoor or both.",
        })
    }),
  amenities: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(MAX_AMENITY_LENGTH, "Use 40 characters or fewer.")
    )
    .max(MAX_AMENITIES, `Choose up to ${MAX_AMENITIES} amenities.`),
})

const imageFile = z
  .custom<File | null>(
    (value) =>
      value === null || (typeof File !== "undefined" && value instanceof File),
    "Choose an image file."
  )
  .superRefine((file, ctx) => {
    const problem = file ? imageFileProblem(file) : null
    if (problem) ctx.addIssue({ code: "custom", message: problem })
  })

const optionalUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(200, "Use 200 characters or fewer.")
    .refine((value) => !/\s/.test(value), `Enter a valid ${label} link.`)

const detailsSchema = z.object({
  logoFile: imageFile,
  coverFile: imageFile,
  description: z
    .string()
    .trim()
    .max(MAX_DESCRIPTION, `Use ${MAX_DESCRIPTION} characters or fewer.`),
  address: z.string().trim().max(200, "Use 200 characters or fewer."),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  facebookUrl: optionalUrl("Facebook"),
  instagramUrl: optionalUrl("Instagram"),
})

const courtsSchema = z
  .object({
    courtCount: z
      .number()
      .int()
      .min(MIN_COURTS, "Add at least one court.")
      .max(MAX_COURTS, `Add up to ${MAX_COURTS} courts for now.`),
    opensAt: z.number().int().min(0).max(23),
    closesAt: z.number().int().min(1).max(24),
    operatingDays: z
      .array(z.enum(WEEKDAYS))
      .min(1, "Choose at least one day you are open."),
  })
  .superRefine((value, ctx) => {
    if (value.closesAt <= value.opensAt)
      ctx.addIssue({
        code: "custom",
        message: "Closing time must be after opening time.",
        path: ["closesAt"],
      })
  })

const ratesSchema = z
  .object({
    hourlyRate: z.string().trim().regex(RATE, rateMessage),
    eveningEnabled: z.boolean(),
    eveningRate: z.string().trim(),
    eveningStartsAtMinute: z.number().int().min(0).max(1439),
  })
  .superRefine((value, ctx) => {
    if (value.eveningEnabled && !RATE.test(value.eveningRate))
      ctx.addIssue({
        code: "custom",
        message: rateMessage,
        path: ["eveningRate"],
      })
  })

const paymentSchema = z.object({
  mode: z.enum(PAYMENT_MODES),
  qrFile: imageFile,
})

const reviewSchema = z.object({
  termsAccepted: z
    .boolean()
    .refine((value) => value, "Agree to the Venue Terms to create your venue."),
})

/**
 * One section per step so `trigger("<step>")` validates only that step. The
 * evening start depends on the hours, so it is checked across sections.
 */
const onboardSchema = z
  .object({
    venue: venueSchema,
    details: detailsSchema,
    courts: courtsSchema,
    rates: ratesSchema,
    payment: paymentSchema,
    review: reviewSchema,
  })
  .superRefine((value, ctx) => {
    const { opensAt, closesAt } = value.courts
    const start = value.rates.eveningStartsAtMinute
    if (
      value.rates.eveningEnabled &&
      (start % 60 !== 0 || start <= opensAt * 60 || start >= closesAt * 60)
    )
      ctx.addIssue({
        code: "custom",
        message: `Pick a time between ${hourLabel(opensAt)} and ${hourLabel(closesAt)}.`,
        path: ["rates", "eveningStartsAtMinute"],
      })
  })

type OnboardValues = z.infer<typeof onboardSchema>

const onboardDefaults: OnboardValues = {
  venue: {
    businessName: "",
    venueName: "",
    slug: "",
    regionCode: "",
    provinceCode: "",
    cityCode: "",
    city: "",
    phone: "",
    timezone: DEFAULT_TIMEZONE,
    courtSetting: null,
    amenities: [],
  },
  details: {
    logoFile: null,
    coverFile: null,
    description: "",
    address: "",
    latitude: null,
    longitude: null,
    facebookUrl: "",
    instagramUrl: "",
  },
  courts: {
    courtCount: 1,
    opensAt: 6,
    closesAt: 22,
    operatingDays: [...WEEKDAYS],
  },
  rates: {
    hourlyRate: "",
    eveningEnabled: false,
    eveningRate: "",
    eveningStartsAtMinute: DEFAULT_EVENING_START_MINUTE,
  },
  payment: { mode: "MANUAL_QR", qrFile: null },
  review: { termsAccepted: false },
}

type ApiFieldProblem = {
  section: OnboardSectionKey
  /** Form field to attach the message to; absent when no field shows errors. */
  field?: FieldPath<OnboardValues>
}

/**
 * The API's redeem validation messages (apps/api/src/owner-invites/owner-invite.rules.ts
 * and venue-slug.utils.ts) start with the field in plain words. Map them back
 * to the step, and the field where one can show the message.
 */
const API_MESSAGE_FIELDS: ReadonlyArray<[RegExp, ApiFieldProblem]> = [
  [/^business name\b/i, { section: "venue", field: "venue.businessName" }],
  [/^venue name\b/i, { section: "venue", field: "venue.venueName" }],
  [/^slug\b/i, { section: "venue", field: "venue.slug" }],
  [/^invalid venue slug\b/i, { section: "venue", field: "venue.slug" }],
  [/^".*" is a reserved name\b/i, { section: "venue", field: "venue.slug" }],
  [/^timezone\b/i, { section: "venue" }],
  [/^court setting\b/i, { section: "venue", field: "venue.courtSetting" }],
  [/^(each )?amenit/i, { section: "venue", field: "venue.amenities" }],
  [
    /^choose no more than \d+ amenities/i,
    { section: "venue", field: "venue.amenities" },
  ],
  [/^address\b/i, { section: "details", field: "details.address" }],
  [/^description\b/i, { section: "details", field: "details.description" }],
  [/^(latitude|longitude)\b/i, { section: "details" }],
  [/^facebook url\b/i, { section: "details", field: "details.facebookUrl" }],
  [/^instagram url\b/i, { section: "details", field: "details.instagramUrl" }],
  [/^terms agreement\b/i, { section: "review", field: "review.termsAccepted" }],
  [
    /^(operating days|choose at least one operating day)\b/i,
    { section: "courts", field: "courts.operatingDays" },
  ],
  [/^court count\b/i, { section: "courts", field: "courts.courtCount" }],
  [/^opening time\b/i, { section: "courts", field: "courts.closesAt" }],
  [/^closing time\b/i, { section: "courts", field: "courts.closesAt" }],
  [/^opening hours\b/i, { section: "courts", field: "courts.closesAt" }],
  [/^\w+'s hours\b/i, { section: "courts", field: "courts.closesAt" }],
  [/^hourly rate\b/i, { section: "rates", field: "rates.hourlyRate" }],
  [/^evening rate\b/i, { section: "rates", field: "rates.eveningRate" }],
  [
    /^evening start\b/i,
    { section: "rates", field: "rates.eveningStartsAtMinute" },
  ],
  [/^payment mode\b/i, { section: "payment" }],
  [/^paymongo is not available\b/i, { section: "payment" }],
  [/^that payment mode is not available\b/i, { section: "payment" }],
]

/** Step (and field, when there is one) that a 400 message from redeem is about. */
function apiMessageField(message: string): ApiFieldProblem | null {
  const text = message.trim()
  return API_MESSAGE_FIELDS.find(([pattern]) => pattern.test(text))?.[1] ?? null
}

/**
 * Money stays a string end to end. Empty optional venue fields are omitted so
 * the API applies its own defaults; the QR file is uploaded separately.
 */
function toRedeemRequest(
  token: string,
  values: OnboardValues
): RedeemOwnerInviteRequest {
  const { venue, details, courts, rates, payment, review } =
    onboardSchema.parse(values)
  const pinned =
    details.latitude !== null && details.longitude !== null
      ? { latitude: details.latitude, longitude: details.longitude }
      : {}
  return {
    token,
    businessName: venue.businessName,
    venueName: venue.venueName,
    slug: venue.slug,
    timezone: venue.timezone,
    ...(venue.city ? { city: venue.city } : {}),
    ...(venue.phone ? { phone: venue.phone } : {}),
    ...(venue.courtSetting ? { courtSetting: venue.courtSetting } : {}),
    ...(venue.amenities.length ? { amenities: venue.amenities } : {}),
    ...(details.description ? { description: details.description } : {}),
    ...(details.address ? { address: details.address } : {}),
    ...(details.facebookUrl ? { facebookUrl: details.facebookUrl } : {}),
    ...(details.instagramUrl ? { instagramUrl: details.instagramUrl } : {}),
    ...pinned,
    // Only the flag: the API stamps the time and terms version itself.
    termsAccepted: review.termsAccepted,
    operatingDays: WEEKDAYS.filter((day) => courts.operatingDays.includes(day)),
    courtCount: courts.courtCount,
    hours: {
      opensAt: hourToTime(courts.opensAt),
      closesAt: hourToTime(courts.closesAt),
    },
    rates: rates.eveningEnabled
      ? {
          hourlyRate: normalizeRate(rates.hourlyRate),
          eveningRate: normalizeRate(rates.eveningRate),
          eveningStartsAtMinute: rates.eveningStartsAtMinute,
        }
      : { hourlyRate: normalizeRate(rates.hourlyRate), eveningRate: null },
    paymentMode: PAYMONGO_AVAILABLE ? payment.mode : "MANUAL_QR",
  }
}

export {
  apiMessageField,
  DEFAULT_TIMEZONE,
  eveningStartHours,
  hourLabel,
  hourToTime,
  imageFileProblem,
  COURT_SETTINGS,
  MAX_AMENITIES,
  MAX_AMENITY_LENGTH,
  MAX_COURTS,
  MAX_DESCRIPTION,
  MIN_COURTS,
  onboardDefaults,
  onboardSchema,
  qrFileProblem,
  PAYMENT_MODES,
  PAYMONGO_AVAILABLE,
  slugFromName,
  slugProblem,
  STEP_KEYS,
  toRedeemRequest,
  WEEKDAYS,
}
export type {
  ApiFieldProblem,
  OnboardSectionKey,
  OnboardStepKey,
  OnboardValues,
}
