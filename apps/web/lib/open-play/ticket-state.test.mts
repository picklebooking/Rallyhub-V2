import assert from "node:assert/strict"
import test from "node:test"
import { getDayLabel, getTicketState } from "./ticket-state.ts"

test("getTicketState is open with two or more seats left", () => {
  assert.equal(getTicketState(4, 0), "open")
  assert.equal(getTicketState(4, 2), "open")
  assert.equal(getTicketState(8, 6), "open")
})

test("getTicketState is last-seat with exactly one seat left", () => {
  assert.equal(getTicketState(4, 3), "last-seat")
  assert.equal(getTicketState(8, 7), "last-seat")
})

test("getTicketState is full at or beyond capacity, and for zero capacity", () => {
  assert.equal(getTicketState(4, 4), "full")
  assert.equal(getTicketState(4, 5), "full")
  assert.equal(getTicketState(0, 0), "full")
})

const MANILA = "Asia/Manila"
// 2026-12-05 10:00 Manila
const NOW = new Date("2026-12-05T02:00:00.000Z")

test("getDayLabel says Today and Tomorrow in the venue zone", () => {
  assert.equal(getDayLabel("2026-12-05T10:00:00.000Z", MANILA, NOW), "Today")
  assert.equal(getDayLabel("2026-12-06T01:00:00.000Z", MANILA, NOW), "Tomorrow")
})

test("getDayLabel formats later days as weekday, month and day", () => {
  assert.equal(
    getDayLabel("2026-12-12T10:00:00.000Z", MANILA, NOW),
    "Sat · Dec 12"
  )
  assert.equal(
    getDayLabel("2027-01-02T04:00:00.000Z", MANILA, NOW),
    "Sat · Jan 2"
  )
})

test("getDayLabel uses the venue zone at the midnight boundary", () => {
  // 2026-12-05T17:00Z is already Dec 6, 01:00 in Manila: Tomorrow, not Today.
  assert.equal(getDayLabel("2026-12-05T17:00:00.000Z", MANILA, NOW), "Tomorrow")
  // Same instant read in UTC is still Dec 5.
  assert.equal(getDayLabel("2026-12-05T17:00:00.000Z", "UTC", NOW), "Today")
})

test("getDayLabel treats a past day as a dated label", () => {
  assert.equal(
    getDayLabel("2026-12-04T10:00:00.000Z", MANILA, NOW),
    "Fri · Dec 4"
  )
})

test("getTicketState guards negative, NaN and infinite input", () => {
  assert.equal(getTicketState(-2, 0), "full")
  assert.equal(getTicketState(Number.NaN, 0), "full")
  assert.equal(getTicketState(Number.POSITIVE_INFINITY, 1), "full")
  assert.equal(getTicketState(4, Number.NaN), "open")
})

test("getDayLabel flips exactly at Manila midnight", () => {
  const now = new Date("2026-12-05T02:00:00.000Z")
  assert.equal(getDayLabel("2026-12-05T15:59:59.999Z", MANILA, now), "Today")
  assert.equal(getDayLabel("2026-12-05T16:00:00.000Z", MANILA, now), "Tomorrow")
})

test("getDayLabel says Tomorrow across a year boundary", () => {
  const now = new Date("2026-12-31T10:00:00.000Z")
  assert.equal(getDayLabel("2027-01-01T04:00:00.000Z", MANILA, now), "Tomorrow")
})

test("getDayLabel returns an empty string for an invalid ISO string", () => {
  assert.equal(getDayLabel("not a date", MANILA, NOW), "")
  assert.equal(getDayLabel("", MANILA, NOW), "")
})
