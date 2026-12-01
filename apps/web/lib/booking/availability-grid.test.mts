import assert from "node:assert/strict"
import test from "node:test"
import { formatHour } from "./availability-grid.ts"

test("formatHour renders 12-hour labels at the edges", () => {
  assert.equal(formatHour(0), "12 AM")
  assert.equal(formatHour(6), "6 AM")
  assert.equal(formatHour(12), "12 PM")
  assert.equal(formatHour(23), "11 PM")
  assert.equal(formatHour(24), "12 AM")
})
