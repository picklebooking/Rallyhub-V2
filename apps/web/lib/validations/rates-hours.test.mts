import assert from "node:assert/strict"
import test from "node:test"

import type { VenueBookingSettingsResponse } from "@workspace/shared"
import { diffValues, ratesHoursDefaults } from "./rates-hours.ts"

const hours = { opensAt: "06:00", closesAt: "22:00" }
const booking: VenueBookingSettingsResponse = {
  venueId: "v",
  timezone: "Asia/Manila",
  isDefault: false,
  minDurationHours: 1,
  maxDurationHours: 3,
  horizonDays: 30,
  startAlignment: "HOUR",
  weeklyHours: {
    monday: hours,
    tuesday: hours,
    wednesday: hours,
    thursday: hours,
    friday: hours,
    saturday: hours,
    sunday: null,
  },
}

test("no changes means clean", () => {
  const base = ratesHoursDefaults(booking, undefined)
  const diff = diffValues(base, structuredClone(base))
  assert.deepEqual(diff, { bookingDirty: false, ratesDirty: false, labels: [] })
})

test("labels changed days, rules and rates", () => {
  const base = ratesHoursDefaults(booking, undefined)
  const next = structuredClone(base)
  next.days[4]!.closesAt = "23:00"
  next.maxDurationHours = "4"
  next.hourlyRate = "900"
  const diff = diffValues(base, next)
  assert.equal(diff.bookingDirty, true)
  assert.equal(diff.ratesDirty, true)
  assert.deepEqual(diff.labels, ["Friday hours", "Booking rules", "Base rate"])
})

test("hours of a closed day are ignored", () => {
  const base = ratesHoursDefaults(booking, undefined)
  const next = structuredClone(base)
  next.days[6]!.opensAt = "09:00"
  assert.equal(diffValues(base, next).bookingDirty, false)
})
