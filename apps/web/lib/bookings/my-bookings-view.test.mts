import assert from "node:assert/strict"
import test from "node:test"
import type { PlayerReservationSummary } from "@workspace/shared"
import { selectMyBookings } from "./my-bookings-view.ts"

function reservation(
  reference: string,
  status: PlayerReservationSummary["status"],
  starts: string[],
): PlayerReservationSummary {
  return {
    reference,
    status,
    venue: {
      id: "venue-1",
      name: "Test Club",
      slug: "test-club",
      timezone: "Asia/Manila",
    },
    items: starts.map((start, index) => ({
      bookingId: `${reference}-${index}`,
      courtId: `court-${index}`,
      courtName: `Court ${index + 1}`,
      start,
      end: new Date(Date.parse(start) + 3_600_000).toISOString(),
      durationHours: 1,
      price: "800.00",
    })),
    total: "800.00",
    holdExpiresAt: null,
  }
}

test("sorts by the earliest item even when a reservation has multiple items", () => {
  const rows = [
    reservation("LATER", "CONFIRMED", ["2026-12-04T10:00:00.000Z"]),
    reservation("MULTI", "AWAITING_PAYMENT", [
      "2026-12-04T12:00:00.000Z",
      "2026-12-04T08:00:00.000Z",
    ]),
    reservation("PAID", "PAYMENT_SUBMITTED", ["2026-12-03T08:00:00.000Z"]),
  ]

  assert.deepEqual(
    selectMyBookings(rows).map(({ reference }) => reference),
    ["PAID", "MULTI", "LATER"],
  )
})

test("orders equal start times by reference and keeps submitted payments after start", () => {
  const rows = [
    reservation("Z-PAID", "PAYMENT_SUBMITTED", ["2020-01-01T08:00:00.000Z"]),
    reservation("B", "CONFIRMED", ["2026-12-04T08:00:00.000Z"]),
    reservation("A", "AWAITING_PAYMENT", ["2026-12-04T08:00:00.000Z"]),
  ]

  assert.deepEqual(
    selectMyBookings(rows).map(({ reference }) => reference),
    ["Z-PAID", "A", "B"],
  )
})

test("returns an empty list for no reservations", () => {
  assert.deepEqual(selectMyBookings([]), [])
})
