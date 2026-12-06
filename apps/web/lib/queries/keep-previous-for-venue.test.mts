import assert from "node:assert/strict"
import test from "node:test"

import { keepPreviousForVenue } from "./keep-previous-for-venue.ts"

const rows = ["booking"]

test("keeps previous rows when only the date range changed", () => {
  const keep = keepPreviousForVenue<string[]>("venue-a")
  assert.equal(
    keep(rows, { queryKey: ["venue-schedule", "venue-a", "2026-12-01"] }),
    rows
  )
})

test("drops previous rows from another venue after a venue switch", () => {
  const keep = keepPreviousForVenue<string[]>("venue-b")
  assert.equal(
    keep(rows, { queryKey: ["venue-schedule", "venue-a", "2026-12-01"] }),
    undefined
  )
})

test("has nothing to keep without a previous query or a venue", () => {
  assert.equal(
    keepPreviousForVenue<string[]>("venue-a")(undefined, undefined),
    undefined
  )
  assert.equal(
    keepPreviousForVenue<string[]>(undefined)(rows, {
      queryKey: ["venue-schedule", "", "2026-12-01"],
    }),
    undefined
  )
})
