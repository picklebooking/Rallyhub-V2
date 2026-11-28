import assert from "node:assert/strict"
import test from "node:test"
import { pollInterval } from "./reservation-polling.ts"
test("polls only awaiting/submitted reservations, every 30 seconds", () => {
  assert.equal(pollInterval("AWAITING_PAYMENT", 0), 30_000)
  assert.equal(pollInterval("PAYMENT_SUBMITTED", 2), 30_000)
  for (const status of [
    "CONFIRMED",
    "CANCELLED",
    "EXPIRED",
    undefined,
  ] as const)
    assert.equal(pollInterval(status, 0), false)
})
test("stops after three consecutive errors and can resume after a success", () => {
  assert.equal(pollInterval("AWAITING_PAYMENT", 3), false)
  assert.equal(pollInterval("PAYMENT_SUBMITTED", 4), false)
  assert.equal(pollInterval("PAYMENT_SUBMITTED", 0), 30_000)
})
