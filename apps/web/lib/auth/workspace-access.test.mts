import assert from "node:assert/strict"
import test from "node:test"
import { hasManagedVenues } from "./workspace-access.ts"

test("denies empty and missing managed venue lists", () => {
  assert.equal(hasManagedVenues([]), false)
  assert.equal(hasManagedVenues(undefined), false)
  assert.equal(hasManagedVenues(null), false)
})

test("allows one or several managed venues", () => {
  assert.equal(hasManagedVenues([{}]), true)
  assert.equal(hasManagedVenues([{}, {}]), true)
})
