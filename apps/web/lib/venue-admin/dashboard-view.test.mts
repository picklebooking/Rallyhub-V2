import assert from "node:assert/strict"
import test from "node:test"

import {
  formatClock,
  formatLongDate,
  formatRange,
  weekdayName,
  blockPlacement,
  blockStyleKey,
  formatWait,
  nowFraction,
  shiftDate,
  timelineColumns,
} from "./dashboard-view.ts"

const TZ = "Asia/Manila"
// 06:00 to 22:00 local.
const timeline = timelineColumns({ startMinute: 360, endMinute: 1320 })!

// Manila is UTC+8, so 06:00 local is 22:00Z the day before.
const at = (hh: number, mm = 0) =>
  new Date(Date.UTC(2026, 10, 29, hh - 8, mm)).toISOString()

test("timeline covers the window in whole hours with labels", () => {
  assert.equal(timeline.labels.length, 16)
  assert.deepEqual(timeline.labels.slice(0, 3), ["6a", "7a", "8a"])
  assert.equal(timeline.labels[6], "12p")
  assert.equal(timeline.labels[15], "9p")
})

test("a closed day has no timeline", () => {
  assert.equal(timelineColumns(null), null)
  // Equal open and close means open all day, matching the API.
  assert.equal(
    timelineColumns({ startMinute: 360, endMinute: 360 })!.labels.length,
    24
  )
})

test("an overnight window runs past midnight and keeps late blocks on the line", () => {
  // 18:00 to 02:00 local.
  const night = timelineColumns({ startMinute: 1080, endMinute: 120 })!
  assert.equal(night.startHour, 18)
  assert.equal(night.endHour, 26)
  assert.deepEqual(night.labels.slice(5), ["11p", "12a", "1a"])
  const late = blockPlacement({ start: at(23), end: at(25) }, TZ, night)!
  assert.equal(late.left, 5 / 8)
  assert.equal(late.width, 2 / 8)
  assert.equal(nowFraction(new Date(at(25)), TZ, night), 7 / 8)
})

test("a window that starts mid-hour rounds outward", () => {
  const t = timelineColumns({ startMinute: 390, endMinute: 1290 })!
  assert.equal(t.startHour, 6)
  assert.equal(t.endHour, 22)
})

test("a block is placed as fractions of the window in venue time", () => {
  const p = blockPlacement({ start: at(6), end: at(7) }, TZ, timeline)!
  assert.equal(p.left, 0)
  assert.equal(p.width, 1 / 16)
  const q = blockPlacement({ start: at(9, 30), end: at(11) }, TZ, timeline)!
  assert.equal(q.left, (3.5 * 60) / 960)
  assert.equal(q.width, 90 / 960)
})

test("a block is clipped at the window edges and dropped outside it", () => {
  const clipped = blockPlacement({ start: at(21), end: at(23) }, TZ, timeline)!
  assert.equal(clipped.left, 15 / 16)
  assert.equal(clipped.width, 1 / 16)
  assert.equal(blockPlacement({ start: at(4), end: at(5) }, TZ, timeline), null)
})

test("a block ending at local midnight is read as the end of the day", () => {
  const p = blockPlacement({ start: at(21), end: at(24) }, TZ, timeline)!
  assert.equal(p.left, 15 / 16)
})

test("now is a fraction inside the window and null outside it", () => {
  assert.equal(nowFraction(new Date(at(14)), TZ, timeline), 0.5)
  assert.equal(nowFraction(new Date(at(3)), TZ, timeline), null)
  assert.equal(nowFraction(new Date(at(23)), TZ, timeline), null)
})

test("status style keys cover live statuses only", () => {
  assert.equal(blockStyleKey("CONFIRMED"), "confirmed")
  assert.equal(blockStyleKey("PAYMENT_SUBMITTED"), "submitted")
  assert.equal(blockStyleKey("AWAITING_PAYMENT"), "unpaid")
  assert.equal(blockStyleKey("CANCELLED"), null)
  assert.equal(blockStyleKey("EXPIRED"), null)
})

test("waits read naturally", () => {
  assert.equal(formatWait(42), "42 min")
  assert.equal(formatWait(60), "1h")
  assert.equal(formatWait(80), "1h 20m")
})

test("shiftDate moves across month and year boundaries", () => {
  assert.equal(shiftDate("2026-11-30", 1), "2026-12-01")
  assert.equal(shiftDate("2026-01-01", -1), "2025-12-31")
})

test("clock and range read in the venue zone", () => {
  assert.equal(
    formatClock(at(15, 20), TZ).replace(/\s/g, " ").toLowerCase(),
    "3:20 pm"
  )
  assert.match(formatRange(at(18), at(20), TZ), /6:00.*to.*8:00/i)
})

test("long dates and weekday names come from the venue date", () => {
  assert.equal(formatLongDate("2026-11-29"), "Sunday, 29 November")
  assert.equal(weekdayName("2026-11-28"), "Saturday")
})
