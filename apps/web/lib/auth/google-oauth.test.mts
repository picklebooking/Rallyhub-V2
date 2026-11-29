import assert from "node:assert/strict"
import test from "node:test"
import { startGoogleSignIn } from "./google-oauth.ts"
test("Google sign-in defaults to dashboard and accepts only validated venue returns", async () => {
  for (const returnTo of [
    undefined,
    "https://evil.com",
    "/venues/the-baseline-club?date=2026-12-01&resume=1",
    "/bookings",
  ]) {
    let received: unknown
    await startGoogleSignIn(async (options) => {
      received = options
      return { error: null }
    }, returnTo)
    assert.deepEqual(received, {
      provider: "google",
      callbackURL:
        returnTo === "/bookings" || returnTo?.startsWith("/venues/")
          ? returnTo
          : "/dashboard",
    })
  }
})
