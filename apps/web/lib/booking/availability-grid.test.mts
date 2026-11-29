import assert from "node:assert/strict"
import test from "node:test"

import {
  buildRows,
  formatHour,
  hiddenPastCount,
  pastCount,
  pickDay,
  summarizeSelection,
  toggleSlot,
} from "./availability-grid.ts"

const base = { openHour: 6, closeHour: 23 }

test("future day shows all 18 rows with Morning, Afternoon, Evening tags", () => {
  const rows = buildRows({
    ...base,
    isToday: false,
    nowHour: 17,
    showPast: false,
  })
  assert.equal(rows.length, 18)
  assert.equal(rows[0]?.tag, "Morning")
  assert.equal(rows.find((r) => r.hour === 12)?.tag, "Afternoon")
  assert.equal(rows.find((r) => r.hour === 17)?.tag, "Evening")
  assert.equal(rows.find((r) => r.hour === 19)?.label, "7 PM – 8 PM")
  assert.deepEqual(
    rows.filter((r) => r.groupStart).map((r) => r.hour),
    [12, 17]
  )
})

test("today at 17 hides 11 past rows and tags 5 PM as Now", () => {
  const args = { ...base, isToday: true, nowHour: 17, showPast: false }
  const rows = buildRows(args)
  assert.equal(rows.length, 7)
  assert.equal(rows[0]?.hour, 17)
  assert.equal(rows[0]?.tag, "Now")
  assert.equal(hiddenPastCount(args), 11)
})

test("showPast reveals past rows marked isPast", () => {
  const rows = buildRows({
    ...base,
    isToday: true,
    nowHour: 17,
    showPast: true,
  })
  assert.equal(rows.length, 18)
  assert.equal(rows.filter((r) => r.isPast).length, 11)
  assert.equal(rows.find((r) => r.hour === 17)?.isPast, false)
})

test("today at 23 shows only the 11 PM row", () => {
  const args = { ...base, isToday: true, nowHour: 23, showPast: false }
  const rows = buildRows(args)
  assert.equal(rows.length, 1)
  assert.equal(rows[0]?.hour, 23)
  assert.equal(rows[0]?.label, "11 PM – 12 AM")
  assert.equal(rows[0]?.tag, "Now")
  assert.equal(hiddenPastCount(args), 17)
})

test("today at 2 AM hides nothing", () => {
  const args = { ...base, isToday: true, nowHour: 2, showPast: false }
  assert.equal(buildRows(args).length, 18)
  assert.equal(hiddenPastCount(args), 0)
  assert.ok(buildRows(args).every((r) => !r.isPast))
})

test("formatHour renders 12-hour labels at the edges", () => {
  assert.equal(formatHour(0), "12 AM")
  assert.equal(formatHour(6), "6 AM")
  assert.equal(formatHour(12), "12 PM")
  assert.equal(formatHour(23), "11 PM")
  assert.equal(formatHour(24), "12 AM")
})

test("toggleSlot adds then removes a key", () => {
  const s0 = { day: 0, selected: [], showPast: false }
  const s1 = toggleSlot(s0, "1|19")
  assert.deepEqual(s1.selected, ["1|19"])
  assert.deepEqual(toggleSlot(s1, "1|19").selected, [])
  assert.deepEqual(s0.selected, [])
})

test("pickDay clears selection and showPast", () => {
  const s = pickDay({ day: 0, selected: ["1|19"], showPast: true }, 3)
  assert.deepEqual(s, { day: 3, selected: [], showPast: false })
})

test("summarizeSelection groups by court and sorts hours", () => {
  const names = [
    "Court 1",
    "Court 2",
    "Court 3",
    "Court 4",
    "Court 5",
    "Court 6",
  ]
  assert.deepEqual(summarizeSelection(["1|20", "1|19", "3|7"], names), {
    count: 3,
    detail: "Court 2 · 7 PM, 8 PM  ·  Court 4 · 7 AM",
  })
})

test("summarizeSelection ignores malformed and duplicate keys", () => {
  const names = ["Court 1", "Court 2"]
  assert.deepEqual(summarizeSelection(["1|19", "1|19", "x|7", "1", ""], names), {
    count: 1,
    detail: "Court 2 · 7 PM",
  })
})

test("pastCount counts past rows regardless of showPast", () => {
  const at = (nowHour: number, isToday = true, showPast = false) =>
    pastCount({ ...base, isToday, nowHour, showPast })
  assert.equal(at(17), 11)
  assert.equal(at(17, true, true), 11)
  assert.equal(at(23), 17)
  assert.equal(at(2), 0)
  assert.equal(at(17, false), 0)
})
