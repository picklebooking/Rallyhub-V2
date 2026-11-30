import assert from "node:assert/strict"
import test from "node:test"
import { homeOpenPlayQuery, startsWithinWeek } from "./home-query.ts"

test("two components mounting milliseconds apart build an identical query", () => {
  const a = homeOpenPlayQuery(new Date("2026-11-30T15:14:17.917Z"))
  const b = homeOpenPlayQuery(new Date("2026-11-30T15:14:17.922Z"))
  assert.deepEqual(a, b)
})

test("from is floored to the minute and pageSize covers the home strip", () => {
  const query = homeOpenPlayQuery(new Date("2026-11-30T15:14:59.999Z"))
  assert.equal(query.from, "2026-11-30T15:14:00.000Z")
  assert.equal(query.pageSize, 5)
})

test("startsWithinWeek keeps games before the 7 day cutoff and drops later ones", () => {
  const from = "2026-11-30T15:14:00.000Z"
  assert.equal(startsWithinWeek("2026-11-30T18:00:00.000Z", from), true)
  assert.equal(startsWithinWeek("2026-12-07T15:13:59.999Z", from), true)
  assert.equal(startsWithinWeek("2026-12-07T15:14:00.000Z", from), false)
  assert.equal(startsWithinWeek("2026-12-20T09:00:00.000Z", from), false)
})
