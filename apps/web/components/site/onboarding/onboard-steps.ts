import type { CourtSetting, Weekday } from "@workspace/shared"

import type { OnboardStepKey } from "@/lib/validations/onboard"

type StepCopy = {
  label: string
  /** One line under the label in the side rail. */
  hint: string
  title: string
  description: string
}

const STEP_COPY: Record<OnboardStepKey, StepCopy> = {
  venue: {
    label: "Venue",
    hint: "Name, booking link and court type",
    title: "Tell us about your venue",
    description:
      "This is what players see when they find you. You can change any of it later.",
  },
  details: {
    label: "Details",
    hint: "Photos, location and links",
    title: "Make your listing stand out",
    description:
      "Add photos, a description, your location and social links. Everything here is optional, and you can finish it later from your dashboard.",
  },
  courts: {
    label: "Courts",
    hint: "How many, and when you open",
    title: "How many courts do you have?",
    description:
      "Players pick a court and a time slot, so count every court they can book.",
  },
  rates: {
    label: "Rates",
    hint: "Standard and evening price",
    title: "What do you charge per hour?",
    description:
      "Set one price per court. Add an evening rate if evenings fill up faster.",
  },
  payment: {
    label: "Payments",
    hint: "How players pay you",
    title: "How do you get paid?",
    description:
      "Players pay you directly. Choose how they send their payment.",
  },
  review: {
    label: "Review",
    hint: "Check everything, then go live",
    title: "Check everything, then create your venue",
    description: "You can edit all of this later from your dashboard.",
  },
}

const TIMEZONES = [
  { value: "Asia/Manila", label: "Philippines (Asia/Manila)" },
  { value: "Asia/Singapore", label: "Singapore (Asia/Singapore)" },
  { value: "Asia/Kuala_Lumpur", label: "Malaysia (Asia/Kuala_Lumpur)" },
  { value: "Asia/Jakarta", label: "Indonesia, Jakarta (Asia/Jakarta)" },
  { value: "Asia/Bangkok", label: "Thailand (Asia/Bangkok)" },
  { value: "Asia/Ho_Chi_Minh", label: "Vietnam (Asia/Ho_Chi_Minh)" },
] as const

const COURT_SETTING_OPTIONS = [
  {
    value: "INDOOR",
    label: "Indoor",
    description: "Covered courts, play in any weather.",
  },
  { value: "OUTDOOR", label: "Outdoor", description: "Open-air courts." },
  {
    value: "BOTH",
    label: "Both",
    description: "A mix of covered and open courts.",
  },
] as const satisfies ReadonlyArray<{
  value: CourtSetting
  label: string
  description: string
}>

/** Suggested amenities; owners can add their own too. */
const AMENITY_SUGGESTIONS = [
  "Parking",
  "Restrooms",
  "Water refill",
  "Lockers",
  "Paddle rental",
  "Pro shop",
  "Seating",
  "Cafe",
] as const

const WEEKDAY_LABELS: Record<Weekday, { short: string; long: string }> = {
  MONDAY: { short: "Mon", long: "Monday" },
  TUESDAY: { short: "Tue", long: "Tuesday" },
  WEDNESDAY: { short: "Wed", long: "Wednesday" },
  THURSDAY: { short: "Thu", long: "Thursday" },
  FRIDAY: { short: "Fri", long: "Friday" },
  SATURDAY: { short: "Sat", long: "Saturday" },
  SUNDAY: { short: "Sun", long: "Sunday" },
}

/** Shared control sizing for this flow (taller than the dashboard defaults). */
const INPUT_CLASS = "h-12 rounded-2xl border-input bg-background px-4 text-base"
const SELECT_TRIGGER_CLASS =
  "w-full rounded-2xl border-input bg-background px-4 text-base data-[size=default]:h-12"

function headingId(step: OnboardStepKey | "done"): string {
  return `onboard-heading-${step}`
}

export {
  AMENITY_SUGGESTIONS,
  COURT_SETTING_OPTIONS,
  headingId,
  INPUT_CLASS,
  SELECT_TRIGGER_CLASS,
  STEP_COPY,
  TIMEZONES,
  WEEKDAY_LABELS,
}
export type { StepCopy }
