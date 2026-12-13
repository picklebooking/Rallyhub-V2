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
test("accepts exactly /onboard with one base64url invite parameter", () => {
  const path = "/onboard?invite=AbC_def-0123456789AbC_def-0123456789xyz"
  assert.equal(safeReturnTo(path), path)
})
test("rejects onboard returns with extra parameters, odd characters or no invite", () => {
  for (const input of [
    "/onboard",
    "/onboard?invite=",
    "/onboard?invite=short",
    "/onboard?invite=AbC_def-0123456789AbC_def-0123456789xyz&next=https://evil.com",
    "/onboard?next=x&invite=AbC_def-0123456789AbC_def-0123456789xyz",
    "/onboard?invite=AbC_def-0123456789AbC_def-0123456789xyz/../x",
    "/onboard?invite=AbC_def-0123456789AbC def-0123456789xyz",
    "/onboard?invite=AbC_def-0123456789AbC%5Cdef-0123456789xyz",
    "/onboard/x?invite=AbC_def-0123456789AbC_def-0123456789xyz",
    "//onboard?invite=AbC_def-0123456789AbC_def-0123456789xyz",
    "/onboard?invite=AbC_def-0123456789AbC_def-0123456789xyz\n",
  ])
    assert.equal(safeReturnTo(input), null, input)
})

test("allows a team invite path and nothing looser", () => {
  const token = "a".repeat(43)
  assert.equal(safeReturnTo(`/team-invite/${token}`), `/team-invite/${token}`)
  for (const value of [
    "/team-invite/short",
    `/team-invite/${token}/x`,
    `/team-invite/${token}?next=//evil.example`,
    `//team-invite/${token}`,
  ])
    assert.equal(safeReturnTo(value), null, value)
})
