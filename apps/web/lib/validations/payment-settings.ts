import { z } from "zod"
import type {
  PutVenuePaymentSettingsRequest,
  VenuePaymentSettingsResponse,
} from "@workspace/shared"

/** Mirrors the API: positive, up to 8 integer digits and 2 decimals. */
const RATE = /^(?=.*[1-9])\d{1,8}(?:\.\d{1,2})?$/
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/
const DEFAULT_EVENING_START = "17:00"

const rateMessage = "Enter an amount above 0 with up to 2 decimals."

const paymentSettingsSchema = z.object({
  hourlyRate: z.string().trim().regex(RATE, rateMessage),
  eveningRate: z
    .string()
    .trim()
    .refine((value) => value === "" || RATE.test(value), rateMessage),
  eveningStart: z.string().regex(HH_MM, "Use a 24-hour time like 17:00."),
})

type PaymentSettingsValues = z.infer<typeof paymentSettingsSchema>

function timeToMinute(time: string): number {
  const [hours, minutes] = time.split(":").map(Number)
  return (hours ?? 0) * 60 + (minutes ?? 0)
}

function minuteToTime(minute: number): string {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`
}

/** Money stays a string end to end; never round-trip it through a float. */
function normalizeRate(value: string): string {
  const [whole = "0", fraction = ""] = value.trim().split(".")
  return `${whole}.${fraction.padEnd(2, "0")}`
}

function toPaymentSettingsRequest(
  values: PaymentSettingsValues
): PutVenuePaymentSettingsRequest {
  return {
    hourlyRate: normalizeRate(values.hourlyRate),
    eveningRate:
      values.eveningRate.trim() === "" ? null : normalizeRate(values.eveningRate),
    eveningStartsAtMinute: timeToMinute(values.eveningStart),
  }
}

function paymentSettingsDefaults(
  settings: VenuePaymentSettingsResponse | undefined
): PaymentSettingsValues {
  return {
    hourlyRate: settings?.hourlyRate ?? "",
    eveningRate: settings?.eveningRate ?? "",
    eveningStart: settings
      ? minuteToTime(settings.eveningStartsAtMinute)
      : DEFAULT_EVENING_START,
  }
}

export {
  minuteToTime,
  normalizeRate,
  paymentSettingsDefaults,
  paymentSettingsSchema,
  RATE,
  rateMessage,
  timeToMinute,
  toPaymentSettingsRequest,
}
export type { PaymentSettingsValues }
