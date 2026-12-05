import assert from "node:assert/strict"
import test from "node:test"

import {
  EMPTY_MANUAL_BOOKING,
  manualBookingSchema,
  toManualBookingRequest,
} from "./manual-booking.ts"

const valid = {
  ...EMPTY_MANUAL_BOOKING,
  courtId: "court-1",
  date: "2026-12-05",
  startTime: "19:00",
  durationHours: 2,
  guestName: "  Maria Santos ",
  guestPhone: " 0917 555 0101 ",
}

test("a complete form parses and trims name and phone", () => {
  const parsed = manualBookingSchema.parse(valid)
  assert.equal(parsed.guestName, "Maria Santos")
  assert.equal(parsed.guestPhone, "0917 555 0101")
})

test("a blank or whitespace guest name is rejected", () => {
  for (const guestName of ["", "   "]) {
    assert.equal(
      manualBookingSchema.safeParse({ ...valid, guestName }).success,
      false
    )
  }
})

test("a malformed time or fractional duration is rejected", () => {
  assert.equal(
    manualBookingSchema.safeParse({ ...valid, startTime: "7pm" }).success,
    false
  )
  assert.equal(
    manualBookingSchema.safeParse({ ...valid, durationHours: 1.5 }).success,
    false
  )
})

test("the request carries the venue offset and omits an empty phone", () => {
  const request = toManualBookingRequest(
    manualBookingSchema.parse({ ...valid, guestPhone: "  " }),
    "Asia/Manila"
  )
  assert.deepEqual(request, {
    courtId: "court-1",
    start: "2026-12-05T19:00:00+08:00",
    durationHours: 2,
    guestName: "Maria Santos",
    paidAtCounter: false,
  })
})
