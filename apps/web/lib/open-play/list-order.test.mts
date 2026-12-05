import assert from "node:assert/strict"
import test from "node:test"
import { formatGameTime } from "./game-time.ts"
import { groupGamesByDay, listingState, orderGames } from "./list-order.ts"

const MANILA = "Asia/Manila"
// 2026-12-05 10:00 Manila
const NOW = new Date("2026-12-05T02:00:00.000Z")

type Game = {
  id: string
  startsAt: string
  capacity: number
  confirmedSeats: number
  isFull: boolean
  venue: { timezone: string }
}

function game(
  id: string,
  startsAt: string,
  confirmedSeats: number,
  capacity = 4,
  timezone = MANILA
): Game {
  return {
    id,
    startsAt,
    capacity,
    confirmedSeats,
    isFull: confirmedSeats >= capacity,
    venue: { timezone },
  }
}

const ids = (games: readonly Game[]) => games.map((g) => g.id)

test("listingState trusts isFull over the seat count", () => {
  assert.equal(listingState({ capacity: 4, confirmedSeats: 1, isFull: true }), "full")
  assert.equal(listingState({ capacity: 4, confirmedSeats: 3, isFull: false }), "last-seat")
  assert.equal(listingState({ capacity: 4, confirmedSeats: 1, isFull: false }), "open")
})

test("orderGames puts games with seats first, each part in start order", () => {
  const games = [
    game("full-early", "2026-12-05T09:00:00.000Z", 4),
    game("open-late", "2026-12-05T12:00:00.000Z", 1),
    game("last-early", "2026-12-05T10:00:00.000Z", 3),
    game("full-late", "2026-12-05T13:00:00.000Z", 4),
  ]
  const { open, full } = orderGames(games)
  assert.deepEqual(ids(open), ["last-early", "open-late"])
  assert.deepEqual(ids(full), ["full-early", "full-late"])
})

test("orderGames does not mutate its input", () => {
  const games = [
    game("b", "2026-12-05T12:00:00.000Z", 1),
    game("a", "2026-12-05T10:00:00.000Z", 1),
  ]
  orderGames(games)
  assert.deepEqual(ids(games), ["b", "a"])
})

test("groupGamesByDay groups by venue-local day in day order", () => {
  const days = groupGamesByDay(
    [
      game("tomorrow", "2026-12-06T01:00:00.000Z", 1),
      game("later", "2026-12-12T10:00:00.000Z", 0),
      game("today-full", "2026-12-05T10:00:00.000Z", 4),
      game("today-open", "2026-12-05T12:00:00.000Z", 2),
    ],
    NOW
  )
  assert.deepEqual(
    days.map((d) => [d.key, d.label, d.date]),
    [
      ["2026-12-05", "Today", "Sat · Dec 5"],
      ["2026-12-06", "Tomorrow", "Sun · Dec 6"],
      ["2026-12-12", "Sat · Dec 12", ""],
    ]
  )
  assert.deepEqual(ids(days[0]!.open), ["today-open"])
  assert.deepEqual(ids(days[0]!.full), ["today-full"])
})

test("groupGamesByDay reads the day in the venue zone, not UTC", () => {
  // 17:00Z on Dec 5 is 01:00 on Dec 6 in Manila.
  const days = groupGamesByDay(
    [game("late", "2026-12-05T17:00:00.000Z", 0)],
    NOW
  )
  assert.equal(days[0]!.key, "2026-12-06")
  assert.equal(days[0]!.label, "Tomorrow")
})

test("groupGamesByDay keeps a day of only full games, and skips bad dates", () => {
  const days = groupGamesByDay(
    [game("full", "2026-12-05T10:00:00.000Z", 4), game("bad", "nope", 0)],
    NOW
  )
  assert.equal(days.length, 1)
  assert.deepEqual(ids(days[0]!.open), [])
  assert.deepEqual(ids(days[0]!.full), ["full"])
})

test("groupGamesByDay returns no days for no games", () => {
  assert.deepEqual(groupGamesByDay([], NOW), [])
})

test("formatGameTime formats in the venue zone and hides a matching zone", () => {
  // 11:00Z is 7:00 PM in Manila.
  const iso = "2026-12-05T11:00:00.000Z"
  assert.deepEqual(formatGameTime(iso, MANILA, MANILA), { time: "7:00 PM", zone: null })
  // Same offset, different zone name: still hidden.
  assert.deepEqual(formatGameTime(iso, MANILA, "Asia/Singapore"), {
    time: "7:00 PM",
    zone: null,
  })
  assert.deepEqual(formatGameTime(iso, MANILA, null), { time: "7:00 PM", zone: null })
})

test("formatGameTime names the venue zone when the viewer is elsewhere", () => {
  const { time, zone } = formatGameTime(
    "2026-12-05T11:00:00.000Z",
    MANILA,
    "America/New_York"
  )
  assert.equal(time, "7:00 PM")
  assert.equal(zone, "GMT+8")
})

test("formatGameTime never throws on bad input", () => {
  assert.deepEqual(formatGameTime("nope", MANILA, MANILA), { time: "", zone: null })
  assert.equal(formatGameTime("2026-12-05T11:00:00.000Z", "Not/AZone", null).time, "11:00 AM")
  assert.deepEqual(
    formatGameTime("2026-12-05T11:00:00.000Z", MANILA, "Not/AZone"),
    { time: "7:00 PM", zone: null }
  )
})

test("orderGames keeps input order for games with the same start", () => {
  const at = "2026-12-05T10:00:00.000Z"
  const { open, full } = orderGames([
    game("open-1", at, 1),
    game("full-1", at, 4),
    game("open-2", at, 2),
    game("full-2", at, 4),
  ])
  assert.deepEqual(ids(open), ["open-1", "open-2"])
  assert.deepEqual(ids(full), ["full-1", "full-2"])
})

test("groupGamesByDay keys mixed zones by each venue's own date", () => {
  // 15:00Z Dec 5 is Dec 5, 10:00 in New York and Dec 5, 23:00 in Manila.
  // 17:00Z Dec 5 is Dec 6, 01:00 in Manila.
  const days = groupGamesByDay(
    [
      game("ny", "2026-12-05T15:00:00.000Z", 1, 4, "America/New_York"),
      game("mnl-late", "2026-12-05T17:00:00.000Z", 1),
      game("mnl", "2026-12-05T14:00:00.000Z", 1),
    ],
    NOW
  )
  assert.deepEqual(
    days.map((d) => [d.key, ids(d.open)]),
    [
      ["2026-12-05", ["mnl", "ny"]],
      ["2026-12-06", ["mnl-late"]],
    ]
  )
})

test("groupGamesByDay falls back to UTC for an invalid venue zone", () => {
  const days = groupGamesByDay(
    [game("bad-zone", "2026-12-05T17:00:00.000Z", 1, 4, "Not/AZone")],
    NOW
  )
  assert.equal(days[0]!.key, "2026-12-05")
  assert.equal(days[0]!.label, "Today")
})
