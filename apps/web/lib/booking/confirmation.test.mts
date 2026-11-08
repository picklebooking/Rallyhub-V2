import assert from "node:assert/strict"
import test from "node:test"

import { buildConfirmationHref } from "./confirmation.ts"

test("href carries venue, date and repeated slot params", () => {
  const href = buildConfirmationHref({
    slug: "the-baseline-club",
    date: "2026-11-07",
    slots: ["1|19", "1|20"],
  })
  const url = new URL(href, "http://x")
  assert.equal(url.pathname, "/bookings/confirmed")
  assert.equal(url.searchParams.get("venue"), "the-baseline-club")
  assert.equal(url.searchParams.get("date"), "2026-11-07")
  assert.deepEqual(url.searchParams.getAll("slot"), ["1|19", "1|20"])
})
