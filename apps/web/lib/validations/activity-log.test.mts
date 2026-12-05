import assert from "node:assert/strict"
import test from "node:test"

import { activityFiltersSchema, toApiRange } from "./activity-log.ts"

test("accepts empty filters", () => {
  assert.equal(activityFiltersSchema.safeParse({}).success, true)
})

test("rejects a start date after the end date", () => {
  const result = activityFiltersSchema.safeParse({
    from: "2026-12-05",
    to: "2026-12-01",
  })
  assert.equal(result.success, false)
})

test("accepts a Better Auth style actor id", () => {
  assert.equal(
    activityFiltersSchema.safeParse({
      actorId: "aB3dE5gH7jK9mN1pQ3sT5vX7zA9cD1fG",
    }).success,
    true
  )
})

test("rejects a non-uuid venue id and an unknown category", () => {
  assert.equal(
    activityFiltersSchema.safeParse({ venueId: "nope" }).success,
    false
  )
  assert.equal(
    activityFiltersSchema.safeParse({ category: "X" }).success,
    false
  )
})

test("includeArchived is only ever true, and an unset filter bar stays empty", () => {
  assert.equal(
    activityFiltersSchema.safeParse({ includeArchived: true }).success,
    true
  )
  assert.equal(
    activityFiltersSchema.safeParse({ includeArchived: false }).success,
    false
  )
  assert.deepEqual(activityFiltersSchema.parse({}), {})
})

test("toApiRange covers whole local days", () => {
  const range = toApiRange({ from: "2026-12-01", to: "2026-12-01" })
  assert.ok(range.from && range.to)
  assert.equal(
    new Date(range.to).getTime() - new Date(range.from).getTime(),
    86_400_000 - 1
  )
  assert.deepEqual(toApiRange({}), { from: undefined, to: undefined })
})
