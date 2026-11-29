import assert from "node:assert/strict"
import test from "node:test"
import { buildVenueDateRail, venueDate } from "./dates.ts"
import { sumPrices, formatPrice } from "./money.ts"
test("date rail follows the venue calendar rather than the browser/Manila calendar", () => {
  const now = new Date("2026-12-01T01:00:00Z")
  assert.equal(venueDate(now, "America/Los_Angeles"), "2026-11-30")
  const days = buildVenueDateRail(now, "America/Los_Angeles", 3)
  assert.deepEqual(
    days.map((d) => d.iso),
    ["2026-11-30", "2026-12-01", "2026-12-02"]
  )
  assert.equal(days[0]?.dow, "Today")
})
test("selection prices sum in exact centavos", () => {
  assert.equal(sumPrices(["0.10", "0.20", "800.00"]), "800.30")
  assert.equal(formatPrice("1600.00"), "₱1,600")
})
