import assert from "node:assert/strict"
import test from "node:test"

import { fillPercent } from "./open-play-view.ts"

test("fill is a clamped whole percentage", () => {
  assert.equal(fillPercent(3, 6), 50)
  assert.equal(fillPercent(7, 6), 100)
  assert.equal(fillPercent(0, 6), 0)
  assert.equal(fillPercent(2, 0), 0)
})
