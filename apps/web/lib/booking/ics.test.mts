import assert from "node:assert/strict"
import test from "node:test"

import { buildIcs } from "./ics.ts"

const NOW = new Date(Date.UTC(2026, 10, 5, 3, 4, 5))
const two = [
  { title: "The Baseline Club - Court 2", location: "IT Park", date: "2026-11-07", startHour: 19, endHour: 21 },
  { title: "The Baseline Club - Court 3", location: "IT Park", date: "2026-11-07", startHour: 8, endHour: 9 },
]

test("one VEVENT per block, UTC times converted from Manila", () => {
  const ics = buildIcs({ events: two, uidSeed: "x", now: NOW })
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 2)
  assert.match(ics, /DTSTART:20261107T110000Z/)
  assert.match(ics, /DTEND:20261107T130000Z/)
  assert.match(ics, /DTSTART:20261107T000000Z/)
  assert.doesNotMatch(ics, /TZID/)
})

test("late evening block stays on the same UTC day", () => {
  const ics = buildIcs({
    events: [{ title: "t", location: "l", date: "2026-11-07", startHour: 23, endHour: 24 }],
    uidSeed: "x",
    now: NOW,
  })
  assert.match(ics, /DTSTART:20261107T150000Z/)
  assert.match(ics, /DTEND:20261107T160000Z/)
})

test("early morning block rolls back to the previous UTC day", () => {
  const ics = buildIcs({
    events: [{ title: "t", location: "l", date: "2026-11-07", startHour: 6, endHour: 7 }],
    uidSeed: "x",
    now: NOW,
  })
  assert.match(ics, /DTSTART:20261106T220000Z/)
})

test("DTSTAMP is the supplied now in UTC", () => {
  const ics = buildIcs({ events: two, uidSeed: "x", now: NOW })
  assert.match(ics, /DTSTAMP:20261105T030405Z/)
})

test("every line ends in CRLF and UIDs are unique", () => {
  const ics = buildIcs({ events: two, uidSeed: "x", now: NOW })
  assert.ok(ics.endsWith("\r\n"))
  assert.equal(ics.replace(/\r\n/g, "").includes("\n"), false)
  const uids = ics.match(/^UID:.*$/gm) ?? []
  assert.equal(uids.length, 2)
  assert.equal(new Set(uids).size, 2)
})

test("escapes commas and semicolons", () => {
  const ics = buildIcs({
    events: [{ title: "A, B", location: "x;y", date: "2026-11-07", startHour: 9, endHour: 10 }],
    uidSeed: "x",
    now: NOW,
  })
  assert.match(ics, /SUMMARY:A\\, B/)
  assert.match(ics, /LOCATION:x\\;y/)
})

test("folds lines longer than 75 octets", () => {
  const ics = buildIcs({
    events: [{ title: "T".repeat(200), location: "l", date: "2026-11-07", startHour: 9, endHour: 10 }],
    uidSeed: "x",
    now: NOW,
  })
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line)
  assert.match(ics, /\r\n T+/)
  assert.equal(ics.replace(/\r\n /g, "").match(/SUMMARY:T{200}/)?.length, 1)
})
