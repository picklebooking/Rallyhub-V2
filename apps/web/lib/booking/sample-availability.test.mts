import assert from "node:assert/strict"
import test from "node:test"

import {
  countOpenCells,
  getSampleCellState,
  getSamplePrice,
  SAMPLE_COURTS,
} from "./sample-availability.ts"

test("reproduces the board's fixed cells", () => {
  assert.equal(getSampleCellState(0, 2, 18), "openplay")
  assert.equal(getSampleCellState(0, 2, 19), "openplay")
  assert.equal(getSampleCellState(0, 1, 19), "available")
  assert.equal(getSampleCellState(0, 1, 20), "available")
  assert.equal(getSampleCellState(1, 5, 12), "closed")
  assert.equal(getSampleCellState(3, 1, 19), "available")
})

test("past hours on day 0 are past, other days never are", () => {
  assert.equal(getSampleCellState(0, 0, 16, 17), "past")
  assert.notEqual(getSampleCellState(0, 0, 17, 17), "past")
  assert.notEqual(getSampleCellState(1, 0, 6, 17), "past")
})

test("past wins over the closed cell", () => {
  assert.equal(getSampleCellState(0, 5, 12, 17), "past")
})

test("six courts with names and subs", () => {
  assert.equal(SAMPLE_COURTS.length, 6)
  assert.deepEqual(SAMPLE_COURTS[4], { name: "Court 5", sub: "Show court" })
})

test("prices start at the venue's listed rate, with a modest evening uplift", () => {
  assert.equal(getSamplePrice(7, 450), 450)
  assert.equal(getSamplePrice(14, 450), 450)
  assert.equal(getSamplePrice(19, 450), 550)
  assert.equal(getSamplePrice(2, 450), null)
})

test("seeded cells match the board formula", () => {
  assert.equal(getSampleCellState(1, 0, 9), "available")
  assert.equal(getSampleCellState(1, 0, 10), "booked")
  assert.equal(getSampleCellState(1, 3, 18), "booked")
  assert.equal(getSampleCellState(2, 4, 20), "available")
})

test("countOpenCells counts available cells for a day", () => {
  let expected = 0
  for (let c = 0; c < 6; c++)
    for (let h = 6; h <= 23; h++)
      if (getSampleCellState(2, c, h, 17) === "available") expected++
  assert.equal(countOpenCells(2, 17), expected)
  assert.ok(expected > 0 && expected < 6 * 18)
})

test("today's open count drops as hours pass", () => {
  // Day 0 at 17:00: only hours 17-23 can be available (7 hours x 6 courts max)
  assert.ok(countOpenCells(0, 17) <= 7 * 6)
  assert.ok(countOpenCells(0, 17) < countOpenCells(0, 6))
  assert.equal(countOpenCells(0, 24), 0)
})
