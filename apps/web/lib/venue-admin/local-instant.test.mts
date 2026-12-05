import assert from "node:assert/strict"
import test from "node:test"

import { localInstant } from "./local-instant.ts"

test("Manila has no DST and a fixed +08:00 offset", () => {
  assert.equal(
    localInstant("2026-12-05", "19:30", "Asia/Manila"),
    "2026-12-05T19:30:00+08:00"
  )
})

test("a DST zone gets the offset in force on that date", () => {
  assert.equal(
    localInstant("2026-01-15", "09:00", "America/New_York"),
    "2026-01-15T09:00:00-05:00"
  )
  assert.equal(
    localInstant("2026-07-15", "09:00", "America/New_York"),
    "2026-07-15T09:00:00-04:00"
  )
})

test("UTC gives +00:00 and the instant round-trips", () => {
  const value = localInstant("2026-12-05", "00:00", "UTC")
  assert.equal(value, "2026-12-05T00:00:00+00:00")
  assert.equal(new Date(value).toISOString(), "2026-12-05T00:00:00.000Z")
})

test("Manila wall time maps to the right UTC instant", () => {
  assert.equal(
    new Date(localInstant("2026-12-05", "07:00", "Asia/Manila")).toISOString(),
    "2026-12-04T23:00:00.000Z"
  )
})

test("a wall time skipped by spring-forward does not exist", () => {
  assert.equal(localInstant("2027-03-14", "02:30", "America/New_York"), null)
  assert.equal(localInstant("2027-03-14", "02:00", "America/New_York"), null)
})

test("times either side of the spring-forward gap resolve normally", () => {
  assert.equal(
    localInstant("2027-03-14", "01:30", "America/New_York"),
    "2027-03-14T01:30:00-05:00"
  )
  assert.equal(
    localInstant("2027-03-14", "03:00", "America/New_York"),
    "2027-03-14T03:00:00-04:00"
  )
})

test("a repeated fall-back wall time uses the earlier instant", () => {
  assert.equal(
    localInstant("2026-11-01", "01:30", "America/New_York"),
    "2026-11-01T01:30:00-04:00"
  )
  assert.equal(
    localInstant("2026-11-01", "03:00", "America/New_York"),
    "2026-11-01T03:00:00-05:00"
  )
})

test("an unknown zone throws", () => {
  assert.throws(
    () => localInstant("2026-12-05", "10:00", "Not/AZone"),
    RangeError
  )
})
