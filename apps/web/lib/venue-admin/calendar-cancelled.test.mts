import assert from "node:assert/strict"
import test from "node:test"

import { cancelledEvents } from "./calendar-cancelled.ts"

const timeline = { startHour: 6, endHour: 22, labels: [] }
const range = (start: string, end: string): string => `${start}..${end}`
const block = {
  reference: "RH-1",
  status: "CANCELLED" as const,
  start: "2026-12-05T02:00:00.000Z", // 10:00 in Manila
  end: "2026-12-05T04:00:00.000Z", // 12:00
  playerName: "Maria",
}

test("a cancelled block maps to a muted event with its title and time", () => {
  const [event] = cancelledEvents([block], timeline, "Asia/Manila", range)
  assert.equal(event?.tone, "ca")
  assert.equal(event?.title, "Maria")
  assert.equal(event?.detail, `${block.start}..${block.end} · Cancelled`)
  assert.equal(event?.top, (10 - 6) / 16)
  assert.equal(event?.span, 2 / 16)
})

test("a guest cancelled booking with no name reads Player", () => {
  const [event] = cancelledEvents(
    [{ ...block, playerName: null }],
    timeline,
    "Asia/Manila",
    range
  )
  assert.equal(event?.title, "Player")
})

test("no cancelledBlocks, or a block outside the timeline, adds nothing", () => {
  assert.deepEqual(cancelledEvents(undefined, timeline, "Asia/Manila", range), [])
  assert.deepEqual(
    cancelledEvents(
      [{ ...block, start: "2026-12-05T20:00:00.000Z", end: "2026-12-05T21:00:00.000Z" }],
      timeline,
      "Asia/Manila",
      range
    ),
    []
  )
})
