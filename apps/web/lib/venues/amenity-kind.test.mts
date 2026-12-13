import assert from "node:assert/strict"
import test from "node:test"

import { amenityKind } from "./amenity-kind.ts"

test("knows each suggested amenity", () => {
  assert.equal(amenityKind("Parking"), "parking")
  assert.equal(amenityKind("Restrooms"), "restroom")
  assert.equal(amenityKind("Water refill"), "water")
  assert.equal(amenityKind("Lockers"), "lockers")
  assert.equal(amenityKind("Paddle rental"), "paddle")
  assert.equal(amenityKind("Pro shop"), "shop")
  assert.equal(amenityKind("Seating"), "seating")
  assert.equal(amenityKind("Cafe"), "cafe")
})

test("matches what owners type themselves", () => {
  assert.equal(amenityKind("FREE PARKING"), "parking")
  assert.equal(amenityKind("Café and snacks"), "cafe")
  assert.equal(amenityKind("Hot showers"), "shower")
  assert.equal(amenityKind("Free Wi-Fi"), "wifi")
  assert.equal(amenityKind("Night lights"), "lights")
  assert.equal(amenityKind("Comfort room / CR"), "restroom")
})

test("falls back for anything else, without matching inside words", () => {
  assert.equal(amenityKind("Ball machine"), "other")
  assert.equal(amenityKind("Crowd stands"), "other")
  assert.equal(amenityKind("Workshop"), "other")
})
