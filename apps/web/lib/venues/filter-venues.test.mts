import assert from "node:assert/strict"
import test from "node:test"

import { filterVenues, parseVenueFilters } from "./filter-venues.ts"

const venues = [
  { name: "The Baseline Club", area: "IT Park & Lahug", courtTypes: ["Indoor"], amenities: ["AC", "Pro shop"] },
  { name: "Ayala Smash Hub", area: "Cebu Business Park & Ayala", courtTypes: ["Indoor", "Covered"], amenities: ["AC"] },
  { name: "Apex Racquet Center", area: "Banilad", courtTypes: ["Covered"], amenities: [] },
  { name: "IT Park Dinkers", area: "IT Park & Lahug", courtTypes: ["Outdoor"], amenities: ["Pro shop"] },
]
const none = { query: "", area: null, types: [], amenities: [] }

test("empty filters return every venue in original order", () => {
  assert.deepEqual(filterVenues(venues, none), venues)
})

test("query matches name or area, case-insensitive", () => {
  assert.deepEqual(filterVenues(venues, { ...none, query: "baseline" }).map((v) => v.name), ["The Baseline Club"])
  assert.deepEqual(filterVenues(venues, { ...none, query: "IT PARK" }).map((v) => v.name), ["The Baseline Club", "IT Park Dinkers"])
})

test("area null means all areas", () => {
  assert.equal(filterVenues(venues, none).length, 4)
  assert.deepEqual(filterVenues(venues, { ...none, area: "Banilad" }).map((v) => v.name), ["Apex Racquet Center"])
})

test("types and amenities require every selected value", () => {
  assert.deepEqual(filterVenues(venues, { ...none, types: ["Indoor", "Covered"] }).map((v) => v.name), ["Ayala Smash Hub"])
  assert.deepEqual(filterVenues(venues, { ...none, amenities: ["AC", "Pro shop"] }).map((v) => v.name), ["The Baseline Club"])
})

test("parseVenueFilters reads q, area, type (repeated) and amenity (repeated)", () => {
  assert.deepEqual(parseVenueFilters(new URLSearchParams("?q=apex&area=Banilad&type=Indoor&type=Covered")), {
    query: "apex",
    area: "Banilad",
    types: ["Indoor", "Covered"],
    amenities: [],
  })
})
