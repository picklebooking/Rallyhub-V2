import assert from "node:assert/strict"
import test from "node:test"

import { resolveVenueId, withVenueParam } from "./selected-venue.ts"

const venues = [{ id: "a" }, { id: "b" }]

test("a managed requested venue wins", () => {
  assert.equal(resolveVenueId(venues, "b"), "b")
})

test("an unknown or missing request falls back to the first venue", () => {
  assert.equal(resolveVenueId(venues, "zzz"), "a")
  assert.equal(resolveVenueId(venues, null), "a")
  assert.equal(resolveVenueId(venues, undefined), "a")
})

test("no venues resolves to nothing", () => {
  assert.equal(resolveVenueId([], "a"), undefined)
})

test("the venue param is added only when there is more than one venue", () => {
  assert.equal(withVenueParam("/venue-admin", "b", 2), "/venue-admin?venue=b")
  assert.equal(withVenueParam("/venue-admin", "a", 1), "/venue-admin")
  assert.equal(withVenueParam("/venue-admin", undefined, 3), "/venue-admin")
  assert.equal(
    withVenueParam("/venue-admin?date=2026-11-29", "b", 2),
    "/venue-admin?date=2026-11-29&venue=b"
  )
})
