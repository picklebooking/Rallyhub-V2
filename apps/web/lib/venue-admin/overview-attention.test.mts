import assert from "node:assert/strict"
import test from "node:test"

import type { VenueClosure } from "@workspace/shared"

import {
  actionSummary,
  activeClosures,
  closureSubtitle,
} from "./overview-attention.ts"

const closure = (endsAt: string): VenueClosure =>
  ({
    id: "c",
    endsAt,
    reason: "MAINTENANCE",
    note: "Resurfacing",
  }) as VenueClosure

test("action summary lists only the open kinds", () => {
  assert.equal(
    actionSummary({ payments: 3, bookings: 1, closures: 1 }),
    "3 payments, 1 booking, 1 closure"
  )
  assert.equal(
    actionSummary({ payments: 0, bookings: 0, closures: 0 }),
    "Nothing waiting on you"
  )
})

test("ended closures drop out; with no clock all stay", () => {
  const now = new Date("2026-12-01T05:00:00Z")
  const list = [
    closure("2026-12-01T04:00:00Z"),
    closure("2026-12-01T06:00:00Z"),
  ]
  assert.equal(activeClosures(list, now).length, 1)
  assert.equal(activeClosures(list, null).length, 2)
})

test("closure subtitle joins reason and note", () => {
  assert.equal(
    closureSubtitle(closure("2026-12-01T06:00:00Z")),
    "Maintenance, Resurfacing"
  )
})
