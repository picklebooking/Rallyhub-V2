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

test("prices follow the old booking panel bands", () => {
  assert.equal(getSamplePrice(7), 700)
  assert.equal(getSamplePrice(14), 750)
  assert.equal(getSamplePrice(19), 800)
  assert.equal(getSamplePrice(2), null)
})

test("countOpenCells counts available cells for a day", () => {
  let expected = 0
  for (let c = 0; c < 6; c++)
    for (let h = 6; h <= 23; h++)
      if (getSampleCellState(2, c, h, 17) === "available") expected++
  assert.equal(countOpenCells(2, 17), expected)
  assert.ok(countOpenCells(0, 17) < countOpenCells(1, 17) + 100)
})
