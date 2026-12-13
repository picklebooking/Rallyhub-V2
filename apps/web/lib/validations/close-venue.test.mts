import assert from "node:assert/strict"
import { test } from "node:test"
import { closeVenueSchema } from "./close-venue.ts"

const ok = (confirmName: string) =>
  closeVenueSchema("Court Yard").safeParse({ confirmName }).success

test("needs the exact venue name, ignoring outer spaces", () => {
  assert.equal(ok("Court Yard"), true)
  assert.equal(ok("  Court Yard "), true)
  assert.equal(ok("court yard"), false)
  assert.equal(ok("Court"), false)
  assert.equal(ok(""), false)
})
