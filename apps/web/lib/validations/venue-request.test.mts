import assert from "node:assert/strict"
import test from "node:test"

import { toVenueRequest, venueRequestSchema } from "./venue-request.ts"

const values = {
  venueName: " Dink Yard ",
  city: "Cebu City",
  courtCount: "4",
  socialPage: "facebook.com/dinkyard",
  contactName: "Jo Cruz",
  email: " Jo@Example.com ",
  website: "",
}

test("sends a tidy request with a numeric court count", () => {
  assert.deepEqual(toVenueRequest(venueRequestSchema.parse(values)), {
    venueName: "Dink Yard",
    city: "Cebu City",
    courtCount: 4,
    socialPage: "facebook.com/dinkyard",
    contactName: "Jo Cruz",
    email: "jo@example.com",
    website: "",
  })
})

test("rejects a missing field, a bad email or a court count out of range", () => {
  for (const bad of [
    { venueName: "  " },
    { email: "nope" },
    { courtCount: "0" },
    { courtCount: "101" },
    { courtCount: "2.5" },
    { courtCount: "" },
  ])
    assert.equal(
      venueRequestSchema.safeParse({ ...values, ...bad }).success,
      false,
      JSON.stringify(bad)
    )
})
