import assert from "node:assert/strict"
import { test } from "node:test"

import type { CourtAvailability } from "@workspace/shared"

import { buildSummaryLines } from "./summary-lines.ts"

const slot = (hour: number, price: string | null = "300.00") => ({
  start: `2026-12-01T${String(hour).padStart(2, "0")}:00:00+08:00`,
  startMinute: hour * 60,
  state: "available" as const,
  price,
})
const court = (id: string, name: string, hours: number[]): CourtAvailability => ({
  courtId: id,
  name,
  slots: hours.map((h) => slot(h)),
})
const cell = (hour: number, courtId: string) => ({
  courtId,
  start: slot(hour).start,
})
const TZ = "Asia/Manila"

test("merges back-to-back hours and splits gaps", () => {
  const courts = [court("a", "Court 1", [9, 10, 14])]
  const [line] = buildSummaryLines([cell(14, "a"), cell(10, "a"), cell(9, "a")], courts, TZ)
  assert.equal(line!.ranges, "9 AM – 11 AM, 2 PM – 3 PM")
  assert.equal(line!.hours, 3)
  assert.equal(line!.price, "900.00")
})

test("groups by court in court-list order and skips untouched courts", () => {
  const courts = [court("a", "Court 1", [9]), court("b", "Court 2", [9]), court("c", "Court 3", [9])]
  const lines = buildSummaryLines([cell(9, "c"), cell(9, "a")], courts, TZ)
  assert.deepEqual(lines.map((l) => l.courtName), ["Court 1", "Court 3"])
})

test("price is null while any slot is unpriced", () => {
  const courts: CourtAvailability[] = [
    { courtId: "a", name: "Court 1", slots: [slot(9), slot(10, null)] },
  ]
  const [line] = buildSummaryLines([cell(9, "a"), cell(10, "a")], courts, TZ)
  assert.equal(line!.price, null)
})

test("returns nothing for an empty selection", () => {
  assert.deepEqual(buildSummaryLines([], [court("a", "Court 1", [9])], TZ), [])
})
