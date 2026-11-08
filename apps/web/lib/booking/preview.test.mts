import assert from "node:assert/strict"
import { afterEach, test } from "node:test"

import { isBookingPreviewEnabled } from "./preview.ts"

const original = process.env.NEXT_PUBLIC_BOOKING_PREVIEW
afterEach(() => {
  if (original === undefined) delete process.env.NEXT_PUBLIC_BOOKING_PREVIEW
  else process.env.NEXT_PUBLIC_BOOKING_PREVIEW = original
})

test("preview is off by default", () => {
  delete process.env.NEXT_PUBLIC_BOOKING_PREVIEW
  assert.equal(isBookingPreviewEnabled(), false)
})

test("preview is on only for the exact string true", () => {
  process.env.NEXT_PUBLIC_BOOKING_PREVIEW = "true"
  assert.equal(isBookingPreviewEnabled(), true)
  for (const v of ["TRUE", "1", "yes", "false", ""]) {
    process.env.NEXT_PUBLIC_BOOKING_PREVIEW = v
    assert.equal(isBookingPreviewEnabled(), false)
  }
})
