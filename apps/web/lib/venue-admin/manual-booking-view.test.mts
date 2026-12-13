import assert from "node:assert/strict"
import test from "node:test"
import type { WeeklyHours } from "@workspace/shared"

import {
  availableStartTimes,
  durationOptions,
  manualPaymentChip,
  playerDisplayName,
  startTimeOptions,
} from "./manual-booking-view.ts"

const fullDay = { opensAt: "00:00", closesAt: "00:00", isOpen24Hours: true }
const fullWeek: WeeklyHours = {
  monday: fullDay,
  tuesday: fullDay,
  wednesday: fullDay,
  thursday: fullDay,
  friday: fullDay,
  saturday: fullDay,
  sunday: fullDay,
}

test("a guest without a name or email shows as Walk-in", () => {
  assert.equal(playerDisplayName({ name: null, email: "" }), "Walk-in")
  assert.equal(playerDisplayName({ name: "  ", email: "" }), "Walk-in")
})

test("a named guest or a player with an email keeps their identity", () => {
  assert.equal(playerDisplayName({ name: "Maria", email: "" }), "Maria")
  assert.equal(playerDisplayName({ name: null, email: "a@b.co" }), "a@b.co")
})

test("manual payment chip reads Paid at counter or Unpaid", () => {
  assert.deepEqual(manualPaymentChip(true), {
    tone: "ok",
    label: "Paid at counter",
  })
  assert.deepEqual(manualPaymentChip(false), { tone: "warn", label: "Unpaid" })
})

test("duration options span the venue's min to max in whole hours", () => {
  assert.deepEqual(durationOptions(1, 4), [1, 2, 3, 4])
  assert.deepEqual(durationOptions(2, 2), [2])
})

test("start times follow the slot alignment", () => {
  assert.equal(startTimeOptions("HOUR").length, 24)
  assert.equal(startTimeOptions("HALF_HOUR").length, 48)
  assert.equal(startTimeOptions("HALF_HOUR")[1], "00:30")
  assert.equal(startTimeOptions("HOUR").at(-1), "23:00")
})

test("today drops start times that have already begun, other days keep the grid", () => {
  // 19:10 in Manila
  const now = new Date("2026-12-05T11:10:00.000Z")
  const today = availableStartTimes(
    "HALF_HOUR",
    "2026-12-05",
    "Asia/Manila",
    now,
    fullWeek
  )
  assert.equal(today[0], "19:30")
  assert.equal(today.at(-1), "23:30")
  assert.equal(
    availableStartTimes("HALF_HOUR", "2026-12-06", "Asia/Manila", now, fullWeek)
      .length,
    48
  )
  assert.equal(
    availableStartTimes("HALF_HOUR", "", "Asia/Manila", now, fullWeek).length,
    0
  )
})

test("a start time equal to the current minute is no longer available", () => {
  const now = new Date("2026-12-05T11:00:00.000Z") // 19:00 Manila
  assert.equal(
    availableStartTimes("HOUR", "2026-12-05", "Asia/Manila", now, fullWeek)[0],
    "20:00"
  )
})

const closed: WeeklyHours = {
  monday: null,
  tuesday: null,
  wednesday: null,
  thursday: null,
  friday: null,
  saturday: null,
  sunday: null,
}
const before = new Date("2026-11-28T00:00:00Z")
test("staff HOUR choices follow the selected weekday opening, HALF_HOUR adds alternate starts", () => {
  const hours: WeeklyHours = {
    ...closed,
    tuesday: { opensAt: "07:30", closesAt: "11:00" },
    wednesday: { opensAt: "08:00", closesAt: "11:00" },
  }
  assert.deepEqual(
    availableStartTimes("HOUR", "2026-12-01", "Asia/Manila", before, hours),
    ["07:30", "08:30", "09:30"]
  )
  assert.deepEqual(
    availableStartTimes(
      "HALF_HOUR",
      "2026-12-01",
      "Asia/Manila",
      before,
      hours
    ),
    ["07:30", "08:00", "08:30", "09:00", "09:30", "10:00"]
  )
  assert.deepEqual(
    availableStartTimes("HOUR", "2026-12-02", "Asia/Manila", before, hours),
    ["08:00", "09:00", "10:00"]
  )
  assert.deepEqual(
    availableStartTimes("HOUR", "2026-12-03", "Asia/Manila", before, hours),
    []
  )
})
test("staff options include the previous weekday's overnight grid", () => {
  const hours: WeeklyHours = {
    ...closed,
    sunday: { opensAt: "20:30", closesAt: "02:30" },
    monday: { opensAt: "08:00", closesAt: "11:00" },
  }
  assert.deepEqual(
    availableStartTimes("HOUR", "2026-11-30", "Asia/Manila", before, hours),
    ["00:30", "01:30", "08:00", "09:00", "10:00"]
  )
})
test("staff half-hour choices extend through midnight only when the next day is continuously open", () => {
  const full = { opensAt: "00:00", closesAt: "00:00", isOpen24Hours: true }
  const hours: WeeklyHours = { ...closed, monday: full, tuesday: full }
  assert.equal(
    availableStartTimes(
      "HALF_HOUR",
      "2026-11-30",
      "Asia/Manila",
      before,
      hours
    ).at(-1),
    "23:30"
  )
  assert.equal(
    availableStartTimes(
      "HALF_HOUR",
      "2026-12-01",
      "Asia/Manila",
      before,
      hours
    ).at(-1),
    "23:00"
  )
})

test("a venue-hosted game is free, not paid or owed", () => {
  assert.deepEqual(manualPaymentChip(true, true), {
    tone: "neutral",
    label: "No charge",
  })
  assert.equal(manualPaymentChip(true).label, "Paid at counter")
  assert.equal(manualPaymentChip(false).label, "Unpaid")
})
