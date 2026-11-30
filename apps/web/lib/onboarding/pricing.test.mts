import assert from "node:assert/strict"
import test from "node:test"
import { formatPesoCents, fullDayCents, rateToCents } from "./pricing.ts"

test("rateToCents parses money strings without floats", () => {
  assert.equal(rateToCents("300"), 30000)
  assert.equal(rateToCents("299.5"), 29950)
  assert.equal(rateToCents(" 0.10 "), 10)
  assert.equal(rateToCents("99999999.99"), 9999999999)
  for (const bad of ["", "0", "abc", "1.234", "-1", "1e3"])
    assert.equal(rateToCents(bad), null, bad)
})

test("formatPesoCents shows centavos only when there are some", () => {
  assert.equal(formatPesoCents(30000), "₱300")
  assert.equal(formatPesoCents(125050), "₱1,250.50")
  assert.equal(formatPesoCents(5), "₱0.05")
})

test("fullDayCents prices each opening hour, switching at the evening start", () => {
  const base = {
    courtCount: 2,
    opensAt: 6,
    closesAt: 22,
    hourlyCents: 30000,
    eveningCents: null,
    eveningStartsAtMinute: 17 * 60,
  }
  assert.equal(fullDayCents(base), 16 * 30000 * 2)
  // 11 standard hours (6-17) + 5 evening hours (17-22), on 2 courts.
  assert.equal(
    fullDayCents({ ...base, eveningCents: 45000 }),
    (11 * 30000 + 5 * 45000) * 2
  )
  assert.equal(fullDayCents({ ...base, opensAt: 0, closesAt: 24 }), 24 * 60000)
})
