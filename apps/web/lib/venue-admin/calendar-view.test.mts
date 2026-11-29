import assert from "node:assert/strict"
import test from "node:test"

import {
  combinedWindow,
  dayHeading,
  weekLabel,
  weekRange,
  weekStart,
} from "./calendar-view.ts"

test("weeks start on Monday, including when given a Sunday", () => {
  assert.equal(weekStart("2026-11-23"), "2026-11-23") // Monday
  assert.equal(weekStart("2026-11-26"), "2026-11-23") // Thursday
  assert.equal(weekStart("2026-11-29"), "2026-11-23") // Sunday
  assert.equal(weekStart("2026-11-30"), "2026-11-30") // next Monday
})

test("a week range spans seven days across a month end", () => {
  const range = weekRange("2026-11-30")
  assert.equal(range.from, "2026-11-30")
  assert.equal(range.to, "2026-12-06")
  assert.equal(range.days.length, 7)
})

test("the combined window covers every open day and skips closed ones", () => {
  assert.deepEqual(
    combinedWindow([
      { openWindow: { startMinute: 360, endMinute: 1320 } },
      { openWindow: null },
      { openWindow: { startMinute: 480, endMinute: 1380 } },
    ]),
    { startMinute: 360, endMinute: 1380 }
  )
  assert.equal(combinedWindow([{ openWindow: null }]), null)
})

test("an overnight day stretches the combined window past midnight", () => {
  assert.deepEqual(
    combinedWindow([
      { openWindow: { startMinute: 600, endMinute: 1320 } },
      { openWindow: { startMinute: 1080, endMinute: 120 } },
    ]),
    { startMinute: 600, endMinute: 1560 }
  )
})

test("labels read naturally", () => {
  assert.equal(weekLabel("2026-11-23", "2026-11-29"), "23 Nov to 29 Nov")
  assert.deepEqual(dayHeading("2026-11-29"), { weekday: "Sun", dayOfMonth: "29" })
})
