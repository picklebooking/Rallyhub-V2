import assert from "node:assert/strict"
import test from "node:test"

import {
  bookingPrefillDate,
  combinedWindow,
  dayHeading,
  weekRange,
} from "./calendar-view.ts"

test("weeks start on Monday, including when given a Sunday", () => {
  assert.equal(weekRange("2026-11-23").from, "2026-11-23") // Monday
  assert.equal(weekRange("2026-11-26").from, "2026-11-23") // Thursday
  assert.equal(weekRange("2026-11-29").from, "2026-11-23") // Sunday
  assert.equal(weekRange("2026-11-30").from, "2026-11-30") // next Monday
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
  assert.deepEqual(dayHeading("2026-11-29"), {
    weekday: "Sun",
    dayOfMonth: "29",
  })
})

const THIS_WEEK = { from: "2026-11-30", to: "2026-12-06" }
const NEXT_WEEK = { from: "2026-12-07", to: "2026-12-13" }

test("week view prefills today only when today is in the shown week", () => {
  assert.equal(
    bookingPrefillDate("week", "2026-12-03", THIS_WEEK, "2026-12-05"),
    "2026-12-05"
  )
})

test("a future week prefills its anchor day, not today", () => {
  assert.equal(
    bookingPrefillDate("week", "2026-12-09", NEXT_WEEK, "2026-12-05"),
    "2026-12-09"
  )
})

test("a past day or week is left empty instead of booking the past", () => {
  assert.equal(
    bookingPrefillDate(
      "day",
      "2026-12-01",
      { from: "2026-12-01", to: "2026-12-01" },
      "2026-12-05"
    ),
    ""
  )
  assert.equal(
    bookingPrefillDate(
      "week",
      "2026-11-25",
      { from: "2026-11-23", to: "2026-11-29" },
      "2026-12-05"
    ),
    ""
  )
})

test("day view keeps its selected date, and an unknown today does not blank it", () => {
  assert.equal(
    bookingPrefillDate(
      "day",
      "2026-12-08",
      { from: "2026-12-08", to: "2026-12-08" },
      "2026-12-05"
    ),
    "2026-12-08"
  )
  assert.equal(
    bookingPrefillDate(
      "day",
      "2026-12-08",
      { from: "2026-12-08", to: "2026-12-08" },
      null
    ),
    "2026-12-08"
  )
})
