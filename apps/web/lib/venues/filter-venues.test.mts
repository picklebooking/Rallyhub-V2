import assert from "node:assert/strict"
import test from "node:test"

import { filterVenues, parseVenueFilters } from "./filter-venues.ts"

const venues = [
  { name: "The Baseline Club", city: "IT Park & Lahug" },
  { name: "Ayala Smash Hub", city: "Cebu Business Park & Ayala" },
  { name: "Apex Racquet Center", city: "Banilad" },
  { name: "IT Park Dinkers", city: "IT Park & Lahug" },
]
const none = { query: "", area: null }

test("empty filters return every venue in original order", () => {
  assert.deepEqual(filterVenues(venues, none), venues)
})

test("query matches name or area, case-insensitive", () => {
  assert.deepEqual(
    filterVenues(venues, { ...none, query: "baseline" }).map((v) => v.name),
    ["The Baseline Club"]
  )
  assert.deepEqual(
    filterVenues(venues, { ...none, query: "IT PARK" }).map((v) => v.name),
    ["The Baseline Club", "IT Park Dinkers"]
  )
})

test("area null means all areas", () => {
  assert.equal(filterVenues(venues, none).length, 4)
  assert.deepEqual(
    filterVenues(venues, { ...none, area: "Banilad" }).map((v) => v.name),
    ["Apex Racquet Center"]
  )
})

test("parseVenueFilters reads real name/city filters and ignores unsupported sample filters", () => {
  assert.deepEqual(
    parseVenueFilters(
      new URLSearchParams("?q=apex&area=Banilad&type=Indoor&type=Covered")
    ),
    {
      query: "apex",
      area: "Banilad",
    }
  )
})
