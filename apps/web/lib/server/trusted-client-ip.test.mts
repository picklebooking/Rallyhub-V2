import assert from "node:assert/strict"
import { test } from "node:test"
import { trustedClientIpForwardHeaders } from "./trusted-client-ip.ts"

test("forwards the Vercel-sanitized client IP as the API proxy header", () => {
  const incoming = new Headers({
    "x-forwarded-for": "spoofed-value",
    "x-vercel-forwarded-for": "198.51.100.12",
  })
  assert.deepEqual(trustedClientIpForwardHeaders(incoming, true), {
    "x-forwarded-for": "198.51.100.12",
  })
})

test("does not forward client-controlled forwarded headers off Vercel", () => {
  const incoming = new Headers({
    "x-forwarded-for": "spoofed-value",
    "x-vercel-forwarded-for": "198.51.100.12",
  })
  assert.deepEqual(trustedClientIpForwardHeaders(incoming, false), {})
})

test("omits the IP header if the Vercel platform header is missing", () => {
  assert.deepEqual(trustedClientIpForwardHeaders(new Headers(), true), {})
})
