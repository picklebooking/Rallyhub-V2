import assert from "node:assert/strict"
import test from "node:test"
import { mapsDirectionsUrl, mapsSearchUrl } from "./maps.ts"

test("directions go to the exact pin", () => {
  assert.equal(
    mapsDirectionsUrl(10.3157, 123.8854),
    "https://www.google.com/maps/dir/?api=1&destination=10.3157,123.8854"
  )
})

test("search falls back to the venue name and address", () => {
  const url = mapsSearchUrl("Banilad Club", "12 Example St")
  assert.ok(url.includes("query=Banilad%20Club%2012%20Example%20St"))
})
