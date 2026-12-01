import type { FieldErrors, Resolver } from "react-hook-form"
import type {
  PutVenueBookingSettingsRequest,
  PutVenuePaymentSettingsRequest,
  VenueBookingSettingsResponse,
  VenuePaymentSettingsResponse,
} from "@workspace/shared"

import {
  toForm,
  toRequest,
  type BookingSettingsForm,
  type DayForm,
} from "../venue-admin/booking-settings-form.ts"
import {
  paymentSettingsDefaults,
  paymentSettingsSchema,
  toPaymentSettingsRequest,
  type PaymentSettingsValues,
} from "./payment-settings.ts"

/** Everything the Rates and hours page edits, in one form. */
type RatesHoursValues = BookingSettingsForm & PaymentSettingsValues

type Changes = {
  bookingDirty: boolean
  ratesDirty: boolean
  /** Human labels such as "Friday hours" or "Base rate". */
  labels: string[]
}

const RATE_FIELDS = ["hourlyRate", "eveningRate", "eveningStart"] as const
const RULE_FIELDS = [
  "minDurationHours",
  "maxDurationHours",
  "horizonDays",
  "startAlignment",
] as const

const RATE_LABELS: Record<(typeof RATE_FIELDS)[number], string> = {
  hourlyRate: "Base rate",
  eveningRate: "Evening rate",
  eveningStart: "Evening start",
}

function ratesHoursDefaults(
  booking: VenueBookingSettingsResponse,
  payment: VenuePaymentSettingsResponse | undefined
): RatesHoursValues {
  return { ...toForm(booking), ...paymentSettingsDefaults(payment) }
}

function dayChanged(a: DayForm, b: DayForm): boolean {
  return (
    a.open !== b.open ||
    (b.open &&
      (a.isOpen24Hours !== b.isOpen24Hours ||
        a.opensAt !== b.opensAt ||
        a.closesAt !== b.closesAt))
  )
}

function diffValues(
  base: RatesHoursValues,
  current: RatesHoursValues
): Changes {
  const labels: string[] = []
  let bookingDirty = false

  current.days.forEach((day, index) => {
    const before = base.days[index]
    if (before && dayChanged(before, day)) {
      labels.push(`${day.label} hours`)
      bookingDirty = true
    }
  })
  if (RULE_FIELDS.some((field) => base[field] !== current[field])) {
    labels.push("Booking rules")
    bookingDirty = true
  }

  const changedRates = RATE_FIELDS.filter(
    (field) => base[field].trim() !== current[field].trim()
  )
  for (const field of changedRates) labels.push(RATE_LABELS[field])

  return { bookingDirty, ratesDirty: changedRates.length > 0, labels }
}

/**
 * Validates hours and rules with the existing booking-settings rules, and the
 * rates with the payment-settings schema. Rates are only checked once they
 * change, so a venue that has not set a rate yet can still save its hours.
 */
function ratesHoursResolver(
  baseline: RatesHoursValues
): Resolver<RatesHoursValues> {
  return (values) => {
    const errors: FieldErrors<RatesHoursValues> = {}
    const changes = diffValues(baseline, values)

    const booking = toRequest(values)
    if (!booking.ok) {
      const { min, max, horizon } = booking.errors
      if (min) errors.minDurationHours = { type: "validate", message: min }
      if (max) errors.maxDurationHours = { type: "validate", message: max }
      if (horizon) errors.horizonDays = { type: "validate", message: horizon }
      const dayErrors = values.days.map((day) => {
        const message = booking.errors[day.key]
        return message ? { closesAt: { type: "validate", message } } : undefined
      })
      if (dayErrors.some(Boolean)) errors.days = dayErrors
    }

    if (changes.ratesDirty) {
      const rates = paymentSettingsSchema.safeParse(values)
      if (!rates.success) {
        for (const issue of rates.error.issues) {
          const field = issue.path[0]
          if (
            field === "hourlyRate" ||
            field === "eveningRate" ||
            field === "eveningStart"
          )
            errors[field] ??= { type: "validate", message: issue.message }
        }
      }
    }

    return Object.keys(errors).length > 0
      ? { values: {}, errors }
      : { values, errors: {} }
  }
}

function toBookingRequest(
  values: RatesHoursValues
): PutVenueBookingSettingsRequest | null {
  const result = toRequest(values)
  return result.ok ? result.request : null
}

function toRatesRequest(
  values: RatesHoursValues
): PutVenuePaymentSettingsRequest {
  return toPaymentSettingsRequest(values)
}

/** Copies the hours and rules from `source` onto `base`. */
function withBookingFrom(
  base: RatesHoursValues,
  source: BookingSettingsForm
): RatesHoursValues {
  return {
    ...base,
    days: source.days.map((day) => ({ ...day })),
    minDurationHours: source.minDurationHours,
    maxDurationHours: source.maxDurationHours,
    horizonDays: source.horizonDays,
    startAlignment: source.startAlignment,
  }
}

/** Copies the three rate fields from `source` onto `base`. */
function withRatesFrom(
  base: RatesHoursValues,
  source: RatesHoursValues
): RatesHoursValues {
  return {
    ...base,
    hourlyRate: source.hourlyRate,
    eveningRate: source.eveningRate,
    eveningStart: source.eveningStart,
  }
}

export {
  diffValues,
  ratesHoursDefaults,
  ratesHoursResolver,
  toBookingRequest,
  toRatesRequest,
  withBookingFrom,
  withRatesFrom,
}
export type { Changes, RatesHoursValues }
