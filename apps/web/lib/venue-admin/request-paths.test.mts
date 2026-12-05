import assert from "node:assert/strict"
import test from "node:test"

import {
  exportReservationsPath,
  filenameFromDisposition,
  manualReservationPath,
  readBlobErrorBody,
  scheduleParams,
  schedulePath,
} from "./request-paths.ts"

test("manual, export and schedule paths use the /v1 prefix", () => {
  assert.equal(
    manualReservationPath("v 1"),
    "/v1/venues/v%201/reservations/manual"
  )
  assert.equal(
    exportReservationsPath("v1"),
    "/v1/venues/v1/reservations/export"
  )
  assert.equal(schedulePath("v1"), "/v1/venues/v1/schedule")
})

test("includeCancelled is sent only when true", () => {
  assert.deepEqual(scheduleParams("2026-12-01", "2026-12-07", true), {
    from: "2026-12-01",
    to: "2026-12-07",
    includeCancelled: true,
  })
  assert.deepEqual(scheduleParams("2026-12-01", "2026-12-07", false), {
    from: "2026-12-01",
    to: "2026-12-07",
  })
  assert.deepEqual(scheduleParams("2026-12-01", "2026-12-07"), {
    from: "2026-12-01",
    to: "2026-12-07",
  })
})

test("filename is read from Content-Disposition with a fallback", () => {
  assert.equal(
    filenameFromDisposition(
      'attachment; filename="bookings-x-2026-12-05.csv"',
      "f.csv"
    ),
    "bookings-x-2026-12-05.csv"
  )
  assert.equal(filenameFromDisposition(null, "f.csv"), "f.csv")
})

test("a JSON error body sent as a blob is readable", async () => {
  const body = await readBlobErrorBody(
    new Blob([JSON.stringify({ message: "from must be on or before to" })])
  )
  assert.deepEqual(body, { message: "from must be on or before to" })
})

test("a non-blob or non-JSON body gives undefined", async () => {
  assert.equal(await readBlobErrorBody({ message: "x" }), undefined)
  assert.equal(await readBlobErrorBody(new Blob(["not json"])), undefined)
})
