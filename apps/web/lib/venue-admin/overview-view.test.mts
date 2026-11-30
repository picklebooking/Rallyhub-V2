import assert from "node:assert/strict"
import test from "node:test"

import type { VenuePulseResponse } from "@workspace/shared"

import {
  activityTimeline,
  deltaView,
  hourText,
  mergeEntries,
  placeInWindow,
  pulsePeriods,
  pulseSeries,
  upcomingBlocks,
  waitSeverity,
} from "./overview-view.ts"

const TZ = "Asia/Manila"
// Manila is UTC+8.
const at = (hh: number, mm = 0) => new Date(Date.UTC(2026, 10, 30, hh - 8, mm))
const open = { startMinute: 360, endMinute: 1320 } // 6 AM to 10 PM

test("the activity window starts at the current hour and spans six hours", () => {
  const t = activityTimeline(open, at(14, 10), TZ)!
  assert.equal(t.startHour, 14)
  assert.equal(t.endHour, 20)
  assert.deepEqual(t.labels, ["2p", "3p", "4p", "5p", "6p", "7p"])
})

test("before opening the window starts at opening time", () => {
  const t = activityTimeline(open, at(4, 30), TZ)!
  assert.equal(t.startHour, 6)
  assert.equal(t.endHour, 12)
})

test("near closing the window is clipped to the open hours", () => {
  const t = activityTimeline(open, at(20, 15), TZ)!
  assert.equal(t.startHour, 20)
  assert.equal(t.endHour, 22)
})

test("after closing it shows the last hours of the day", () => {
  const t = activityTimeline(open, at(23, 0), TZ)!
  assert.equal(t.startHour, 16)
  assert.equal(t.endHour, 22)
})

test("a closed day has no activity window", () => {
  assert.equal(activityTimeline(null, at(14), TZ), null)
})

test("overnight venues keep the window past midnight", () => {
  const night = { startMinute: 1080, endMinute: 120 } // 6 PM to 2 AM
  const t = activityTimeline(night, at(23, 30), TZ)!
  assert.equal(t.startHour, 23)
  assert.equal(t.endHour, 26)
})

const block = (reference: string, startH: number, endH: number) => ({
  reference,
  status: "CONFIRMED" as const,
  start: at(startH).toISOString(),
  end: at(endH).toISOString(),
  playerName: reference,
})
const courts = [
  {
    courtId: "c1",
    name: "Court 1",
    status: "ACTIVE" as const,
    blocks: [
      block("past", 9, 10),
      block("now", 14, 15),
      block("later", 16, 17),
    ],
  },
  {
    courtId: "c2",
    name: "Court 2",
    status: "ACTIVE" as const,
    blocks: [block("far", 21, 22), block("also", 14, 16)],
  },
]

test("upcoming blocks are the ones in the window that have not ended", () => {
  const timeline = activityTimeline(open, at(14, 10), TZ)!
  const items = upcomingBlocks(courts, timeline, TZ, at(14, 10))
  assert.deepEqual(
    items.map((i) => i.reference),
    ["now", "also", "later"]
  )
  assert.equal(items[0]?.courtName, "Court 1")
})

test("wait severity grows at one and two hours", () => {
  assert.equal(waitSeverity(5), "normal")
  assert.equal(waitSeverity(59), "normal")
  assert.equal(waitSeverity(60), "warn")
  assert.equal(waitSeverity(119), "warn")
  assert.equal(waitSeverity(120), "critical")
})

test("delta view names direction and keeps one decimal", () => {
  assert.deepEqual(deltaView(14), { kind: "up", text: "+14%" })
  assert.deepEqual(deltaView(13.7), { kind: "up", text: "+13.7%" })
  assert.deepEqual(deltaView(-6.9), { kind: "down", text: "−6.9%" })
  assert.deepEqual(deltaView(0.4), { kind: "flat", text: "0%" })
  assert.deepEqual(deltaView(null), { kind: "none", text: "No comparison yet" })
})

test("pulse series turns money strings into chart numbers", () => {
  const pulse = {
    daily: [
      { day: 1, revenue: "400.00", previousRevenue: "250.50" },
      { day: 2, revenue: "900.00", previousRevenue: null },
    ],
  } as unknown as VenuePulseResponse
  assert.deepEqual(pulseSeries(pulse), [
    { day: 1, thisMonth: 400, lastMonth: 250.5 },
    { day: 2, thisMonth: 900, lastMonth: null },
  ])
})

test("merging marks removed items as leaving and new ones as fresh", () => {
  const first = mergeEntries([], [{ id: "a" }, { id: "b" }], (i) => i.id, false)
  assert.deepEqual(
    first.map((e) => [e.key, e.leaving, e.fresh]),
    [
      ["a", false, false],
      ["b", false, false],
    ]
  )
  const next = mergeEntries(
    first,
    [{ id: "b" }, { id: "c" }],
    (i) => i.id,
    true
  )
  assert.deepEqual(
    next.map((e) => [e.key, e.leaving, e.fresh]),
    [
      ["a", true, false],
      ["b", false, false],
      ["c", false, true],
    ]
  )
})

test("a leaving item keeps its place instead of jumping to the end", () => {
  const first = mergeEntries(
    [],
    [{ id: "a" }, { id: "b" }, { id: "c" }],
    (i) => i.id,
    false
  )
  const next = mergeEntries(
    first,
    [{ id: "a" }, { id: "c" }],
    (i) => i.id,
    true
  )
  assert.deepEqual(
    next.map((e) => [e.key, e.leaving]),
    [
      ["a", false],
      ["b", true],
      ["c", false],
    ]
  )
})

test("an item that returns while leaving comes back", () => {
  const first = mergeEntries([], [{ id: "a" }], (i) => i.id, false)
  const gone = mergeEntries(first, [], (i) => i.id, true)
  assert.equal(gone[0]?.leaving, true)
  const back = mergeEntries(gone, [{ id: "a" }], (i) => i.id, true)
  assert.equal(back[0]?.leaving, false)
})

test("blocks are placed against the visible window and may sit just outside it", () => {
  const timeline = activityTimeline(open, at(14, 10), TZ)! // 2 PM to 8 PM
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9)
  const first = placeInWindow(block("a", 14, 15), TZ, timeline)!
  near(first.left, 0)
  near(first.width, 1 / 6)
  const before = placeInWindow(block("b", 13, 14), TZ, timeline)!
  near(before.left, -1 / 6)
  const after = placeInWindow(block("c", 20, 21), TZ, timeline)!
  near(after.left, 1)
  assert.equal(placeInWindow(block("d", 11, 12), TZ, timeline), null)
})

test("hour text wraps past midnight", () => {
  assert.equal(hourText(0), "12 AM")
  assert.equal(hourText(12), "12 PM")
  assert.equal(hourText(14), "2 PM")
  assert.equal(hourText(26), "2 AM")
})

test("pulse periods name both months and day ranges", () => {
  assert.deepEqual(
    pulsePeriods({
      date: "2026-11-30",
      elapsedDays: 30,
      previousElapsedDays: 30,
    }),
    {
      thisMonth: "November",
      lastMonth: "October",
      thisRange: "Nov 1\u201330",
      lastRange: "Oct 1\u201330",
    }
  )
  assert.equal(
    pulsePeriods({ date: "2027-01-05", elapsedDays: 5, previousElapsedDays: 5 })
      .lastMonth,
    "December"
  )
})
