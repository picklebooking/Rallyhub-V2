import assert from "node:assert/strict"
import test from "node:test"
import { QueryClient } from "@tanstack/react-query"
import { invalidateVenueSchedule } from "./invalidate-venue.ts"
import { venueKeys } from "./venue-keys.ts"

test("venue changes invalidate cached dates and public slug views without touching other admin venues", async () => {
  const client = new QueryClient()
  const affected = [
    [...venueKeys.schedule("a"), "2026-12-01", "2026-12-07"],
    [...venueKeys.dashboard("a"), "today"],
    [...venueKeys.availability, "venue-slug", "2026-12-01"],
    [...venueKeys.publicDetail, "venue-slug"],
    venueKeys.publicList,
  ]
  const unrelated = [...venueKeys.schedule("b"), "2026-12-01", "2026-12-07"]
  for (const key of [...affected, unrelated]) client.setQueryData(key, {})
  await invalidateVenueSchedule(client, "a")
  for (const key of affected)
    assert.equal(client.getQueryState(key)?.isInvalidated, true)
  assert.equal(client.getQueryState(unrelated)?.isInvalidated, false)
  client.clear()
})
