import assert from "node:assert/strict"
import test from "node:test"

import { fillPercent, hasStarted, weekAnchor } from "./open-play-view.ts"

test("fill is a clamped whole percentage", () => {
  assert.equal(fillPercent(3, 6), 50)
  assert.equal(fillPercent(7, 6), 100)
  assert.equal(fillPercent(0, 6), 0)
  assert.equal(fillPercent(2, 0), 0)
})

test("a game can be cancelled only before it starts", () => {
  const start = "2026-12-14T02:00:00.000Z"
  assert.equal(hasStarted(start, new Date("2026-12-14T01:59:59.000Z")), false)
  assert.equal(hasStarted(start, new Date(start)), true)
  assert.equal(hasStarted(start, new Date("2026-12-14T03:00:00.000Z")), true)
})

test("the default week follows the venue's date, not UTC", () => {
  // Sunday 16:30 UTC is already Monday in Manila.
  const now = new Date("2026-12-13T16:30:00.000Z")
  assert.equal(weekAnchor(null, now, "Asia/Manila"), "2026-12-14")
  assert.equal(weekAnchor("2026-12-01", now, "Asia/Manila"), "2026-12-01")
  assert.equal(weekAnchor("nonsense", now, "Asia/Manila"), "2026-12-14")
})
