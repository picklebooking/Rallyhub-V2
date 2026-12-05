import assert from "node:assert/strict"
import test from "node:test"

import {
  EMPTY_FILTERS,
  applyFilterPatch,
  hasActiveFilters,
  rangeError,
  rangeLabel,
  toExportQuery,
  toQuery,
  totalPages,
} from "./bookings-filters.ts"

test("empty filters send only paging", () => {
  assert.deepEqual(toQuery(EMPTY_FILTERS), { page: 1, pageSize: 25 })
})

test("set filters are sent, search is trimmed, blanks are dropped", () => {
  assert.deepEqual(
    toQuery({
      status: "CONFIRMED",
      courtId: "",
      from: "2026-11-01",
      to: "",
      q: "  mandal ",
      page: 2,
    }),
    { status: "CONFIRMED", from: "2026-11-01", q: "mandal", page: 2, pageSize: 25 }
  )
  assert.deepEqual(toQuery({ ...EMPTY_FILTERS, q: "   " }), {
    page: 1,
    pageSize: 25,
  })
})

test("active filters are detected, paging alone is not a filter", () => {
  assert.equal(hasActiveFilters(EMPTY_FILTERS), false)
  assert.equal(hasActiveFilters({ ...EMPTY_FILTERS, page: 3 }), false)
  assert.equal(hasActiveFilters({ ...EMPTY_FILTERS, status: "EXPIRED" }), true)
  assert.equal(hasActiveFilters({ ...EMPTY_FILTERS, q: " x" }), true)
})

test("page maths", () => {
  assert.equal(totalPages(0, 25), 1)
  assert.equal(totalPages(25, 25), 1)
  assert.equal(totalPages(26, 25), 2)
  assert.equal(rangeLabel(0, 1, 25), "0 results")
  assert.equal(rangeLabel(63, 2, 25), "26 to 50 of 63")
  assert.equal(rangeLabel(63, 3, 25), "51 to 63 of 63")
})

test("an inverted date range is an error", () => {
  assert.equal(rangeError("2026-11-10", "2026-11-01") !== null, true)
  assert.equal(rangeError("2026-11-01", "2026-11-01"), null)
  assert.equal(rangeError("", "2026-11-01"), null)
})

test("a court is sent only when one is chosen and counts as an active filter", () => {
  assert.deepEqual(toQuery({ ...EMPTY_FILTERS, courtId: "c-1" }), {
    courtId: "c-1",
    page: 1,
    pageSize: 25,
  })
  assert.equal(hasActiveFilters({ ...EMPTY_FILTERS, courtId: "c-1" }), true)
})

test("the export query carries the filters but never paging", () => {
  assert.deepEqual(
    toExportQuery({
      ...EMPTY_FILTERS,
      status: "CONFIRMED",
      courtId: "c-1",
      q: " ana ",
      page: 4,
    }),
    { status: "CONFIRMED", courtId: "c-1", q: "ana" }
  )
  assert.deepEqual(toExportQuery(EMPTY_FILTERS), {})
})

test("any filter patch returns to the first page", () => {
  assert.deepEqual(
    applyFilterPatch({ ...EMPTY_FILTERS, page: 3 }, { courtId: "c-2" }),
    { ...EMPTY_FILTERS, courtId: "c-2", page: 1 }
  )
})
