import assert from "node:assert/strict"
import test from "node:test"

import {
  minuteToTime,
  paymentSettingsDefaults,
  paymentSettingsSchema,
  timeToMinute,
  toPaymentSettingsRequest,
} from "./payment-settings.ts"

const valid = { hourlyRate: "800", eveningRate: "", eveningStart: "17:00" }

test("accepts a whole-peso hourly rate and an empty evening rate", () => {
  assert.equal(paymentSettingsSchema.safeParse(valid).success, true)
})

test("rejects zero, negative, non-numeric and 3-decimal rates", () => {
  for (const bad of ["0", "0.00", "-5", "abc", "12.345", "", "1e3"]) {
    assert.equal(
      paymentSettingsSchema.safeParse({ ...valid, hourlyRate: bad }).success,
      false,
      `hourlyRate ${JSON.stringify(bad)} should be rejected`
    )
  }
})

test("evening rate is optional but must be valid when present", () => {
  assert.equal(
    paymentSettingsSchema.safeParse({ ...valid, eveningRate: "900.50" }).success,
    true
  )
  assert.equal(
    paymentSettingsSchema.safeParse({ ...valid, eveningRate: "0" }).success,
    false
  )
})

test("evening start must be a 24-hour HH:MM time", () => {
  for (const bad of ["24:00", "7:00", "17:60", "", "5pm"]) {
    assert.equal(
      paymentSettingsSchema.safeParse({ ...valid, eveningStart: bad }).success,
      false,
      `eveningStart ${JSON.stringify(bad)} should be rejected`
    )
  }
  assert.equal(
    paymentSettingsSchema.safeParse({ ...valid, eveningStart: "00:00" }).success,
    true
  )
})

test("time and minute helpers round-trip", () => {
  assert.equal(timeToMinute("17:00"), 1020)
  assert.equal(timeToMinute("00:05"), 5)
  assert.equal(minuteToTime(1020), "17:00")
  assert.equal(minuteToTime(5), "00:05")
  assert.equal(minuteToTime(1439), "23:59")
})

test("request normalises money to two decimals as strings, never floats", () => {
  assert.deepEqual(
    toPaymentSettingsRequest({
      hourlyRate: " 800 ",
      eveningRate: "950.5",
      eveningStart: "18:30",
    }),
    { hourlyRate: "800.00", eveningRate: "950.50", eveningStartsAtMinute: 1110 }
  )
})

test("an empty evening rate is sent as null so it can be cleared", () => {
  assert.deepEqual(toPaymentSettingsRequest(valid), {
    hourlyRate: "800.00",
    eveningRate: null,
    eveningStartsAtMinute: 1020,
  })
})

test("defaults come from the saved settings, or sensible blanks", () => {
  assert.deepEqual(paymentSettingsDefaults(undefined), {
    hourlyRate: "",
    eveningRate: "",
    eveningStart: "17:00",
  })
  assert.deepEqual(
    paymentSettingsDefaults({
      venueId: "v",
      hourlyRate: "800.00",
      eveningRate: "900.00",
      eveningStartsAtMinute: 1080,
      hasQr: true,
      qrUrl: null,
    }),
    { hourlyRate: "800.00", eveningRate: "900.00", eveningStart: "18:00" }
  )
})
