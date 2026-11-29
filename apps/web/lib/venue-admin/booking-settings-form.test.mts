import assert from "node:assert/strict"
import test from "node:test"

import type { VenueBookingSettingsResponse } from "@workspace/shared"
import {
  TIME_OPTIONS,
  timeLabel,
  toForm,
  toRequest,
  windowMinutes,
} from "./booking-settings-form.ts"

const hours = { opensAt: "06:00", closesAt: "22:00" }
const settings: VenueBookingSettingsResponse = {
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

test("settings round-trip through the form unchanged", () => {
  const result = toRequest(toForm(settings))
  assert.equal(result.ok, true)
  if (result.ok) {
    assert.deepEqual(result.request.weeklyHours, settings.weeklyHours)
    assert.equal(result.request.horizonDays, 30)
    assert.equal(result.request.startAlignment, "HOUR")
  }
})

test("a closed day stays closed and keeps default times if reopened", () => {
  const form = toForm(settings)
  const sunday = form.days[6]!
  assert.equal(sunday.open, false)
  assert.equal(sunday.opensAt, "06:00")
})

test("numbers must be whole and in range, max not below min", () => {
  const form = toForm(settings)
  const bad = toRequest({
    ...form,
    minDurationHours: "0",
    maxDurationHours: "x",
    horizonDays: "400",
  })
  assert.equal(bad.ok, false)
  if (!bad.ok) {
    assert.ok(bad.errors.min && bad.errors.max && bad.errors.horizon)
  }
  const inverted = toRequest({ ...form, minDurationHours: "4", maxDurationHours: "2" })
  assert.equal(inverted.ok, false)
  if (!inverted.ok) assert.match(inverted.errors.max ?? "", /at least/)
})

test("hours shorter than the shortest booking are rejected for open days only", () => {
  const form = toForm({ ...settings, minDurationHours: 2 })
  form.days[0] = { ...form.days[0]!, opensAt: "10:00", closesAt: "11:00" }
  const result = toRequest(form)
  assert.equal(result.ok, false)
  if (!result.ok) assert.ok(result.errors.monday)
})

test("a close at or before the open runs past midnight", () => {
  assert.equal(windowMinutes("18:00", "02:00"), 8 * 60)
  assert.equal(windowMinutes("06:00", "06:00"), 1440)
})

test("time options are half-hour steps with friendly labels", () => {
  assert.equal(TIME_OPTIONS.length, 48)
  assert.equal(TIME_OPTIONS[0], "00:00")
  assert.equal(TIME_OPTIONS[47], "23:30")
  assert.equal(timeLabel("00:00"), "12:00 AM")
  assert.equal(timeLabel("13:30"), "1:30 PM")
})
