import assert from "node:assert/strict"
import test from "node:test"

import { buildIcs } from "./ics.ts"

test("builds one VEVENT per block with Asia/Manila times", () => {
  const ics = buildIcs({
    events: [
      { title: "The Baseline Club - Court 2", location: "IT Park", date: "2026-11-07", startHour: 19, endHour: 21 },
      { title: "The Baseline Club - Court 3", location: "IT Park", date: "2026-11-07", startHour: 8, endHour: 9 },
    ],
    uidSeed: "x",
  })
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 2)
  assert.match(ics, /DTSTART;TZID=Asia\/Manila:20261107T190000/)
  assert.match(ics, /DTEND;TZID=Asia\/Manila:20261107T210000/)
  assert.match(ics, /\r\nEND:VCALENDAR\r\n$/)
})

test("escapes commas and ends past midnight on the same day at 24h", () => {
  const ics = buildIcs({
    events: [{ title: "A, B", location: "x;y", date: "2026-11-07", startHour: 23, endHour: 24 }],
    uidSeed: "x",
  })
  assert.match(ics, /SUMMARY:A\\, B/)
  assert.match(ics, /LOCATION:x\\;y/)
  assert.match(ics, /DTEND;TZID=Asia\/Manila:20261108T000000/)
})
