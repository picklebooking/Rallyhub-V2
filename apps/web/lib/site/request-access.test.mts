import assert from "node:assert/strict"
import test from "node:test"
import { requestAccessHref } from "./request-access.ts"

test("a valid owner email becomes a mailto link with a subject", () => {
  const href = requestAccessHref("  hello@rallyhub.example ")
  assert.ok(href?.startsWith("mailto:hello@rallyhub.example?subject="))
  assert.doesNotMatch(href ?? "", /\s/)
})

test("an unset or blank address hides the call to action", () => {
  for (const value of [undefined, null, "", "   "]) {
    assert.equal(requestAccessHref(value), null)
  }
})

test("malformed addresses and header-injection attempts are rejected", () => {
  for (const value of [
    "not-an-email",
    "a@b",
    "two@@example.com",
    "a b@example.com",
    "a@example.com?bcc=x@evil.com",
    "a@example.com,b@example.com",
    "<a@example.com>",
  ]) {
    assert.equal(requestAccessHref(value), null, value)
  }
})
