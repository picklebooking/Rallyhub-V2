import assert from "node:assert/strict"
import test from "node:test"
import { describeAuthError, isVerificationFailure } from "./auth-error.ts"

test("account_not_linked explains the email already has an account and to verify first", () => {
  const copy = describeAuthError("account_not_linked")
  assert.equal(copy.code, "account_not_linked")
  assert.match(copy.title, /already has an account/i)
  assert.match(copy.description, /verif/i)
  assert.equal(copy.action.href, "/sign-in")
})

test("code matching ignores case and surrounding whitespace", () => {
  assert.equal(describeAuthError("  ACCESS_DENIED ").code, "access_denied")
})

test("unknown, missing and prototype-key codes get the generic copy", () => {
  for (const input of [undefined, null, "", "nope", "__proto__", "toString"]) {
    const copy = describeAuthError(input)
    assert.equal(copy.code, "unknown")
    assert.match(copy.title, /couldn't sign you in/i)
  }
})

test("query text is never echoed into the copy", () => {
  const copy = describeAuthError("<script>alert(1)</script>")
  assert.equal(copy.code, "unknown")
  assert.doesNotMatch(JSON.stringify(copy), /alert|<script/)
})

test("any non-empty verification error marks the link unusable", () => {
  assert.equal(isVerificationFailure("invalid_token"), true)
  assert.equal(isVerificationFailure("token_expired"), true)
  assert.equal(isVerificationFailure(undefined), false)
  assert.equal(isVerificationFailure("  "), false)
})
