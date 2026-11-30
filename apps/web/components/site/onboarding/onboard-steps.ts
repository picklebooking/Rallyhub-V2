import type { OnboardStepKey } from "@/lib/validations/onboard"

type StepCopy = { label: string; title: string; description: string }

const STEP_COPY: Record<OnboardStepKey, StepCopy> = {
  venue: {
    label: "Venue",
    title: "Tell us about your venue",
    description:
      "This is what players see when they find you. You can change any of it later.",
  },
  courts: {
    label: "Courts",
    title: "How many courts do you have?",
    description:
      "Players pick a court and a time slot, so count every court they can book.",
  },
  rates: {
    label: "Rates",
    title: "What do you charge per hour?",
    description:
      "Set one price per court. Add an evening rate if evenings fill up faster.",
  },
  payment: {
    label: "Payments",
    title: "How do you get paid?",
    description:
      "Players pay you directly. Choose how they send their payment.",
  },
  review: {
    label: "Review",
    title: "Check everything, then create your venue",
    description:
      "You can edit all of this later from your dashboard.",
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

/** Shared control sizing for this flow (taller than the dashboard defaults). */
const INPUT_CLASS = "h-12 rounded-2xl border-input bg-background px-4 text-base"
const SELECT_TRIGGER_CLASS =
  "w-full rounded-2xl border-input bg-background px-4 text-base data-[size=default]:h-12"

function headingId(step: OnboardStepKey | "done"): string {
  return `onboard-heading-${step}`
}

export { headingId, INPUT_CLASS, SELECT_TRIGGER_CLASS, STEP_COPY, TIMEZONES }
export type { StepCopy }
