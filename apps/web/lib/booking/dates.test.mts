import assert from "node:assert/strict"
import test from "node:test"

import { buildDateRail, getManilaNow } from "./dates.ts"

test("getManilaNow uses Asia/Manila (UTC+8)", () => {
  // 2026-11-07T17:30Z is 2026-11-08 01:30 in Manila
  const n = getManilaNow(new Date("2026-11-07T17:30:00Z"))
  assert.equal(n.iso, "2026-11-08")
  assert.equal(n.hour, 1)
})

test("buildDateRail gives 14 days starting today", () => {
  const rail = buildDateRail(new Date("2026-11-07T04:00:00Z"))
  assert.equal(rail.length, 14)
  assert.equal(rail[0]?.iso, "2026-11-07")
  assert.equal(rail[0]?.dow, "Today")
  assert.equal(rail[0]?.num, "7")
  assert.equal(rail[1]?.dow, "Sun")
  assert.equal(rail[1]?.longLabel, "Sun, Nov 8")
  assert.equal(rail[0]?.longLabel, "Today, Nov 7")
  assert.equal(rail[13]?.iso, "2026-11-20")
})

test("rail rolls over month ends", () => {
  const rail = buildDateRail(new Date("2026-11-29T04:00:00Z"))
  assert.equal(rail[2]?.iso, "2026-12-01")
  assert.equal(rail[2]?.num, "1")
})
