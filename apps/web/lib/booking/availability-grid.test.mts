import assert from "node:assert/strict"
import test from "node:test"
import { formatHour, countOpenHours } from "./availability-grid.ts"

test("formatHour renders 12-hour labels at the edges", () => {
  assert.equal(formatHour(0), "12 AM")
  assert.equal(formatHour(6), "6 AM")
  assert.equal(formatHour(12), "12 PM")
  assert.equal(formatHour(23), "11 PM")
  assert.equal(formatHour(24), "12 AM")
})

test("half-hour labels include minutes while whole-hour labels stay unchanged", () => {
  assert.equal(formatHour(7.5), "7:30 AM")
  assert.equal(formatHour(7), "7 AM")
  assert.equal(formatHour(24.5), "12:30 AM")
  assert.equal(formatHour(12.5), "12:30 PM")
})
test("available hours count non-overlapping tiles rather than alternative starts", () => {
  assert.equal(countOpenHours([540, 570, 600, 630]), 2)
  assert.equal(countOpenHours([630, 540, 600, 540]), 2)
  assert.equal(countOpenHours([540, 600, 660]), 3)
  assert.equal(countOpenHours([1410, 1470, 1500]), 2)
  assert.equal(countOpenHours([]), 0)
})
