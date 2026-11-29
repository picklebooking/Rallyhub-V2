import assert from "node:assert/strict"
import test from "node:test"
import {
  isEmailNotVerifiedError,
  verificationCallbackURL,
  verifyEmailHref,
} from "./email-verification.ts"

test("only the EMAIL_NOT_VERIFIED code is recognised", () => {
  assert.equal(isEmailNotVerifiedError({ code: "EMAIL_NOT_VERIFIED" }), true)
  assert.equal(isEmailNotVerifiedError({ code: "SLOT_TAKEN" }), false)
  assert.equal(isEmailNotVerifiedError(new Error("EMAIL_NOT_VERIFIED")), false)
  for (const value of [null, undefined, "EMAIL_NOT_VERIFIED", 403]) {
    assert.equal(isEmailNotVerifiedError(value), false)
  }
})

test("verification callback keeps a safe return path, encoded", () => {
  const back = "/venues/the-baseline-club?date=2026-12-01&resume=1"
  assert.equal(
    verificationCallbackURL(back),
    `/auth/verified?returnTo=${encodeURIComponent(back)}`
  )
  assert.equal(
    verificationCallbackURL("/bookings"),
    "/auth/verified?returnTo=%2Fbookings"
  )
})

test("verification callback drops unsafe or missing return paths", () => {
  for (const value of [undefined, null, "", "https://evil.com", "//evil.com"]) {
    assert.equal(verificationCallbackURL(value), "/auth/verified")
  }
})

test("verify-email href carries only a safe return path", () => {
  const back = "/venues/the-baseline-club?date=2026-12-01&resume=1"
  assert.equal(
    verifyEmailHref(back),
    `/auth/verify-email?returnTo=${encodeURIComponent(back)}`
  )
  assert.equal(verifyEmailHref("https://evil.com"), "/auth/verify-email")
  assert.equal(verifyEmailHref(undefined), "/auth/verify-email")
})
