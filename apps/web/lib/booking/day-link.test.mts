import assert from "node:assert/strict"
import test from "node:test"

import {
  bookableDate,
  localDateIso,
  parseDayParam,
  venueHref,
  venueListHref,
} from "./day-link.ts"

test("localDateIso counts calendar days in the viewer's zone", () => {
  // Local-time constructor, so the assertion holds in any test zone.
  const late = new Date(2026, 11, 31, 23, 30)
  assert.equal(localDateIso(late, 0), "2026-12-31")
  assert.equal(localDateIso(late, 1), "2027-01-01")
  assert.equal(localDateIso(new Date(2026, 1, 28, 0, 15), 1), "2026-03-01")
  assert.equal(late.getDate(), 31, "input is not mutated")
})

test("parseDayParam accepts only one real YYYY-MM-DD", () => {
  assert.equal(parseDayParam("2026-12-14"), "2026-12-14")
  for (const bad of [
    undefined,
    null,
    "",
    "tomorrow",
    "2026-2-3",
    "2026-02-30",
    "2026-13-01",
    "2026-12-14T00:00:00Z",
    ["2026-12-14", "2026-12-15"],
  ])
    assert.equal(parseDayParam(bad), undefined, String(bad))
})

test("venueListHref keeps the query and date separate", () => {
  assert.equal(venueListHref("", "2026-12-14"), "/venues?date=2026-12-14")
  assert.equal(venueListHref("  ", "2026-12-14"), "/venues?date=2026-12-14")
  const url = new URL(venueListHref(" A&B #1 ", "2026-12-14"), "http://x")
  assert.equal(url.searchParams.get("q"), "A&B #1")
  assert.equal(url.searchParams.get("date"), "2026-12-14")
})

test("venueHref adds the date only when there is one", () => {
  assert.equal(venueHref("club"), "/venues/club")
  assert.equal(venueHref("club", "2026-12-14"), "/venues/club?date=2026-12-14")
})

test("bookableDate falls back to today outside the range", () => {
  const range = ["2026-12-13", "2026-12-14"] as const
  assert.equal(bookableDate("2026-12-14", ...range), "2026-12-14")
  assert.equal(bookableDate("2026-12-12", ...range), "2026-12-13")
  assert.equal(bookableDate("2026-12-16", ...range), "2026-12-13")
  assert.equal(bookableDate(undefined, ...range), "2026-12-13")
})
