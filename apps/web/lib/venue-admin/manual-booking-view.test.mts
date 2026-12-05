import assert from "node:assert/strict"
import test from "node:test"

import {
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
