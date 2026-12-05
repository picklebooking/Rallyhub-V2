import assert from "node:assert/strict"
import test from "node:test"

import {
  availableStartTimes,
  durationOptions,
  manualPaymentChip,
  playerDisplayName,
  startTimeOptions,
} from "./manual-booking-view.ts"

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
    now
  )
  assert.equal(today[0], "19:30")
  assert.equal(today.at(-1), "23:30")
  assert.equal(
    availableStartTimes("HALF_HOUR", "2026-12-06", "Asia/Manila", now).length,
    48
  )
  assert.equal(
    availableStartTimes("HALF_HOUR", "", "Asia/Manila", now).length,
    48
  )
})

test("a start time equal to the current minute is no longer available", () => {
  const now = new Date("2026-12-05T11:00:00.000Z") // 19:00 Manila
  assert.equal(
    availableStartTimes("HOUR", "2026-12-05", "Asia/Manila", now)[0],
    "20:00"
  )
})
