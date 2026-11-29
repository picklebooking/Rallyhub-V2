import assert from "node:assert/strict"
import test from "node:test"
import { safeReturnTo } from "./safe-return-to.ts"
test("rejects external, protocol-relative, scheme, backslash, control and encoded redirects", () => {
  for (const input of [
    "https://evil.com",
    "//evil.com",
    "/venues//evil.com",
    "/\\evil.com",
    "javascript:alert(1)",
    "/venues/x\n",
    "/venues/x%0a",
    "/venues/x%255c",
    "/venues/../dashboard",
    "/venues/%2e%2e/dashboard",
    "%2f%2fevil.com",
    "/venues/%",
    "/bookings?x=1",
    "/bookings/x",
    "/bookings//evil",
    "/bookings/%2e%2e/dashboard",
    "/bookings/%252e%252e/dashboard",
    "/dashboard",
    undefined,
    null,
  ])
    assert.equal(safeReturnTo(input), null, String(input))
})
test("accepts exactly /bookings as an auth return path", () => {
  assert.equal(safeReturnTo("/bookings"), "/bookings")
})
test("accepts a venue returnTo after an encode/decode round trip", () => {
  const path = "/venues/the-baseline-club?date=2026-12-01&resume=1"
  assert.equal(safeReturnTo(decodeURIComponent(encodeURIComponent(path))), path)
})
