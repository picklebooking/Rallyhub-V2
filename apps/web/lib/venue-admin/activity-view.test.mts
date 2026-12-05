import assert from "node:assert/strict"
import test from "node:test"

import type { ActivityLogEntry } from "@workspace/shared"

import { describeEntry, formatValue, humanizeKey } from "./activity-view.ts"

function entry(over: Partial<ActivityLogEntry> = {}): ActivityLogEntry {
  return {
    id: "1",
    seq: "1",
    tenantId: "t",
    venueId: "v",
    actorId: "u",
    actorName: "Ana",
    actorEmail: "ana@example.com",
    actorRole: "STAFF",
    action: "PAYMENT_CONFIRMED",
    actionLabel: "Payment confirmed",
    category: "PAYMENTS",
    entityType: "Reservation",
    entityId: "r",
    entityLabel: "RH-1",
    summary: "Payment confirmed",
    before: null,
    after: null,
    metadata: null,
    createdAt: "2026-12-05T13:37:00.000Z",
    ...over,
  }
}

test("humanizeKey turns field names into plain labels", () => {
  assert.equal(humanizeKey("hourlyRate"), "Hourly rate")
  assert.equal(humanizeKey("paidAtCounter"), "Paid at counter")
  assert.equal(humanizeKey("status"), "Status")
})

test("formatValue reads naturally", () => {
  assert.equal(
    formatValue("status", "PAYMENT_SUBMITTED", null),
    "Payment submitted"
  )
  assert.equal(formatValue("paidAtCounter", true, null), "Yes")
  assert.equal(
    formatValue("courts", ["Court 1", "Court 2"], null),
    "Court 1, Court 2"
  )
  assert.equal(formatValue("eveningRate", null, null), "Not set")
  assert.equal(formatValue("total", "1200.00", null), "₱1,200")
  assert.equal(
    formatValue("start", "2026-12-05T13:37:00.000Z", "Asia/Manila"),
    "Dec 5, 2026, 9:37 PM"
  )
  assert.equal(formatValue("guestName", "Ramon", null), "Ramon")
})

test("a change shows before and after with readable labels", () => {
  const d = describeEntry(
    entry({
      before: { status: "PAYMENT_SUBMITTED", resolvedById: "u1" },
      after: { status: "CONFIRMED", resolvedById: "u1" },
    }),
    null
  )
  assert.equal(d.kind, "changed")
  assert.deepEqual(d.rows, [
    { label: "Status", before: "Payment submitted", after: "Confirmed" },
  ])
})

test("a creation lists what was recorded with no empty 'before'", () => {
  const d = describeEntry(
    entry({
      action: "RESERVATION_MANUAL_CREATED",
      before: null,
      after: { guestName: "Ramon", courts: ["Court 1"], paidAtCounter: false },
    }),
    null
  )
  assert.equal(d.kind, "recorded")
  assert.deepEqual(d.rows, [
    { label: "Guest name", value: "Ramon" },
    { label: "Courts", value: "Court 1" },
    { label: "Paid at counter", value: "No" },
  ])
})

test("technical ids are hidden and extras skip venue snapshots", () => {
  const d = describeEntry(
    entry({
      before: null,
      after: { resolvedById: "abc" },
      metadata: {
        venueName: "X",
        venueTimezone: "Asia/Manila",
        seed: true,
        rowCount: 12,
      },
    }),
    null
  )
  assert.deepEqual(d.rows, [])
  assert.deepEqual(d.extras, [{ label: "Row count", value: "12" }])
})

test("facts include person, role, venue and a precise time", () => {
  const d = describeEntry(entry(), "Asia/Manila")
  assert.equal(d.title, "Payment confirmed")
  assert.equal(d.who, "Ana")
  assert.equal(d.whoDetail, "Staff · ana@example.com")
  assert.equal(d.when, "Dec 5, 2026, 9:37:00 PM")
})
