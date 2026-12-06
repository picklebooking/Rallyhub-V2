import assert from "node:assert/strict"
import test from "node:test"
import type { PlayerReservationSummary } from "@workspace/shared"
import {
  groupMyBookings,
  relativeDayLabel,
  selectMyBookings,
} from "./my-bookings-view.ts"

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

test("groups by what needs attention, keeping soonest-first order inside each group", () => {
  const rows = [
    reservation("C2", "CONFIRMED", ["2026-12-09T08:00:00.000Z"]),
    reservation("P2", "AWAITING_PAYMENT", ["2026-12-08T08:00:00.000Z"]),
    reservation("X", "CANCELLED", ["2026-12-07T08:00:00.000Z"]),
    reservation("R", "PAYMENT_SUBMITTED", ["2026-12-07T08:00:00.000Z"]),
    reservation("P1", "AWAITING_PAYMENT", ["2026-12-05T08:00:00.000Z"]),
    reservation("C1", "CONFIRMED", ["2026-12-06T08:00:00.000Z"]),
    reservation("E", "EXPIRED", ["2026-12-01T08:00:00.000Z"]),
  ]
  const groups = groupMyBookings(rows)
  assert.deepEqual(
    groups.map((g) => [g.id, g.reservations.map((r) => r.reference)]),
    [
      ["payment", ["P1", "P2"]],
      ["review", ["R"]],
      ["confirmed", ["C1", "C2"]],
      ["ended", ["E", "X"]],
    ],
  )
})

test("omits empty groups", () => {
  const groups = groupMyBookings([
    reservation("C", "CONFIRMED", ["2026-12-09T08:00:00.000Z"]),
  ])
  assert.deepEqual(groups.map((g) => g.id), ["confirmed"])
})

test("labels the day relative to now in the venue time zone", () => {
  // 2026-12-06 23:30 in Manila is already 2026-12-06; 17:00Z = 01:00 on the 7th there.
  const now = Date.parse("2026-12-06T15:30:00.000Z") // 23:30 Manila, Dec 6
  const label = (iso: string) => relativeDayLabel(iso, "Asia/Manila", now)
  assert.equal(label("2026-12-06T10:00:00.000Z"), "Today")
  assert.equal(label("2026-12-06T17:00:00.000Z"), "Tomorrow")
  assert.equal(label("2026-12-09T02:00:00.000Z"), "In 3 days")
  assert.equal(label("2026-12-05T02:00:00.000Z"), "Past")
})

test("falls back to nothing for an unknown time zone", () => {
  assert.equal(relativeDayLabel("2026-12-06T10:00:00.000Z", "Nope/Zone", 0), "")
})
