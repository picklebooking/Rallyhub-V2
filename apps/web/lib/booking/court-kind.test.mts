import assert from "node:assert/strict"
import test from "node:test"

import { courtFilters, matchesCourtFilter } from "./court-kind.ts"

const indoor = { placement: "INDOOR", isPremium: false } as const
const outdoor = { placement: "OUTDOOR", isPremium: false } as const
const premium = { placement: "INDOOR", isPremium: true } as const
const plain = { placement: null, isPremium: false } as const

test("offers only the filters that would narrow the list", () => {
  assert.deepEqual(courtFilters([indoor, outdoor, premium]), [
    "all",
    "indoor",
    "outdoor",
    "premium",
  ])
  assert.deepEqual(courtFilters([indoor, indoor, premium]), ["all", "premium"])
})

test("offers no filters when they would not tell courts apart", () => {
  assert.deepEqual(courtFilters([indoor, indoor]), [])
  assert.deepEqual(courtFilters([plain, plain]), [])
  assert.deepEqual(courtFilters([premium]), [])
})

test("matches a court against a filter", () => {
  assert.equal(matchesCourtFilter(premium, "all"), true)
  assert.equal(matchesCourtFilter(premium, "premium"), true)
  assert.equal(matchesCourtFilter(premium, "indoor"), true)
  assert.equal(matchesCourtFilter(outdoor, "indoor"), false)
  assert.equal(matchesCourtFilter(plain, "outdoor"), false)
  assert.equal(matchesCourtFilter(undefined, "premium"), false)
  assert.equal(matchesCourtFilter(undefined, "all"), true)
})
