import assert from "node:assert/strict"
import test from "node:test"

import { fillPercent, groupByDate, seatsLeftLabel } from "./open-play-view.ts"

test("fill is a clamped whole percentage", () => {
  assert.equal(fillPercent(3, 6), 50)
  assert.equal(fillPercent(7, 6), 100)
  assert.equal(fillPercent(0, 6), 0)
  assert.equal(fillPercent(2, 0), 0)
})

test("seats left reads naturally", () => {
  assert.equal(seatsLeftLabel(6, 6), "Full")
  assert.equal(seatsLeftLabel(5, 6), "1 seat left")
  assert.equal(seatsLeftLabel(2, 6), "4 seats left")
  assert.equal(seatsLeftLabel(9, 6), "Full")
})

test("games group by date in order", () => {
  const games = [
    { start: "2026-11-29T01:00:00Z" },
    { start: "2026-11-29T03:00:00Z" },
    { start: "2026-11-30T01:00:00Z" },
  ]
  const groups = groupByDate(games, (s) => s.slice(0, 10))
  assert.deepEqual(groups.map((g) => [g.date, g.games.length]), [
    ["2026-11-29", 2],
    ["2026-11-30", 1],
  ])
  assert.deepEqual(groupByDate([], (s) => s), [])
})
