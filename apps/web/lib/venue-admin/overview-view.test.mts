import assert from "node:assert/strict"
import test from "node:test"

import type { VenuePulseResponse } from "@workspace/shared"

import { deltaView, pulsePeriods, pulseSeries } from "./overview-view.ts"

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
