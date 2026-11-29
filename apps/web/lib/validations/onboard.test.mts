import assert from "node:assert/strict"
import test from "node:test"
import {
  onboardDefaults,
  onboardSchema,
  slugFromName,
  slugProblem,
  toRedeemRequest,
} from "./onboard.ts"

const valid = {
  ...onboardDefaults,
  businessName: "Baseline Sports Inc.",
  venueName: "The Baseline Club",
  slug: "the-baseline-club",
}

test("slug problems mirror the API rules", () => {
  assert.equal(slugProblem("the-baseline-club"), null)
  assert.equal(slugProblem("ab"), "Use at least 3 characters.")
  assert.match(slugProblem("a".repeat(64)) ?? "", /63/)
  for (const bad of ["Upper", "has space", "-lead", "trail-", "under_score"])
    assert.ok(slugProblem(bad), bad)
  assert.match(slugProblem("two--hyphens") ?? "", /two hyphens/)
})

test("slugFromName produces a valid slug when it can", () => {
  assert.equal(slugFromName("The Baseline Club"), "the-baseline-club")
  assert.equal(slugFromName("  Café   Pickleball!! "), "cafe-pickleball")
  assert.equal(slugFromName("---"), "")
  const long = slugFromName("x".repeat(100))
  assert.equal(long.length, 63)
  assert.equal(slugProblem(slugFromName("Cebu / Mandaue Courts #2")), null)
})

test("the form requires names and a valid slug", () => {
  assert.equal(onboardSchema.safeParse(valid).success, true)
  assert.equal(
    onboardSchema.safeParse({ ...valid, businessName: " " }).success,
    false
  )
  assert.equal(
    onboardSchema.safeParse({ ...valid, venueName: "x" }).success,
    false
  )
  assert.equal(
    onboardSchema.safeParse({ ...valid, slug: "Bad Slug" }).success,
    false
  )
  assert.equal(
    onboardSchema.safeParse({ ...valid, businessName: "x".repeat(81) }).success,
    false
  )
})

test("redeem request trims, includes the token and omits empty optionals", () => {
  const body = toRedeemRequest("tok", {
    ...valid,
    venueName: "  The Baseline Club ",
    city: "",
    phone: "",
  })
  assert.deepEqual(body, {
    token: "tok",
    businessName: "Baseline Sports Inc.",
    venueName: "The Baseline Club",
    slug: "the-baseline-club",
    timezone: "Asia/Manila",
  })
  const full = toRedeemRequest("tok", {
    ...valid,
    city: "Cebu City",
    phone: "0917 000 0000",
  })
  assert.equal(full.city, "Cebu City")
  assert.equal(full.phone, "0917 000 0000")
})
