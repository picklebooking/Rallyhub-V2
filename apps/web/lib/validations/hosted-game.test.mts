import assert from "node:assert/strict"
import { test } from "node:test"
import { hostedGameSchema, toHostedGameRequest } from "./hosted-game.ts"

const valid = {
  courtId: "c1",
  date: "2027-01-05",
  startTime: "18:00",
  durationHours: 2,
  capacity: "8",
  isPublic: true,
}

test("needs a court, date, time and 2 to 64 seats", () => {
  assert.equal(hostedGameSchema.safeParse(valid).success, true)
  for (const patch of [
    { courtId: "" },
    { date: "" },
    { startTime: "" },
    { durationHours: 0 },
    { capacity: "1" },
    { capacity: "65" },
    { capacity: "4.5" },
    { capacity: "" },
  ])
    assert.equal(
      hostedGameSchema.safeParse({ ...valid, ...patch }).success,
      false,
      JSON.stringify(patch)
    )
})

test("sends the venue's wall time with its offset and a numeric capacity", () => {
  const body = toHostedGameRequest(valid, "Asia/Manila")
  assert.equal(body.start, "2027-01-05T18:00:00+08:00")
  assert.equal(body.capacity, 8)
  assert.equal(body.isPublic, true)
})
