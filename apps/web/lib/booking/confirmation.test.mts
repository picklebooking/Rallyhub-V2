import assert from "node:assert/strict"
import test from "node:test"

import { buildConfirmationHref, groupBlocks, parseBookingConfirmation } from "./confirmation.ts"
import { SAMPLE_COURTS } from "./sample-availability.ts"

test("href carries venue, date and repeated slot params", () => {
  const href = buildConfirmationHref({
    slug: "the-baseline-club",
    date: "2026-11-07",
    slots: ["1|19", "1|20"],
  })
  const url = new URL(href, "http://x")
  assert.equal(url.pathname, "/bookings/confirmed")
  assert.equal(url.searchParams.get("venue"), "the-baseline-club")
  assert.equal(url.searchParams.get("date"), "2026-11-07")
  assert.deepEqual(url.searchParams.getAll("slot"), ["1|19", "1|20"])
})

const SLUGS = ["the-baseline-club", "dink-and-chill"]
const q = (s: string) => new URLSearchParams(s)

test("round-trips through buildConfirmationHref", () => {
  const href = buildConfirmationHref({ slug: "the-baseline-club", date: "2026-11-07", slots: ["1|19", "1|20"] })
  const result = parseBookingConfirmation(new URL(href, "http://x").searchParams, SLUGS)
  assert.deepEqual(result, {
    ok: true,
    slug: "the-baseline-club",
    date: "2026-11-07",
    slots: [
      { court: 1, hour: 19 },
      { court: 1, hour: 20 },
    ],
  })
})

test("rejects a missing venue, an unknown venue, a bad date, no slots, or a slot outside 0-5 courts / 6-23 hours", () => {
  const bad = [
    "date=2026-11-07&slot=1|19",
    "venue=nope&date=2026-11-07&slot=1|19",
    "venue=the-baseline-club&date=2026-02-31&slot=1|19",
    "venue=the-baseline-club&date=11-07-2026&slot=1|19",
    "venue=the-baseline-club&slot=1|19",
    "venue=the-baseline-club&date=2026-11-07",
    "venue=the-baseline-club&date=2026-11-07&slot=6|19",
    "venue=the-baseline-club&date=2026-11-07&slot=-1|19",
    "venue=the-baseline-club&date=2026-11-07&slot=1|5",
    "venue=the-baseline-club&date=2026-11-07&slot=1|24",
    "venue=the-baseline-club&date=2026-11-07&slot=1|19&slot=junk",
    "venue=the-baseline-club&date=2026-11-07&slot=1.5|19",
  ]
  for (const s of bad) assert.deepEqual(parseBookingConfirmation(q(s), SLUGS), { ok: false }, s)
})

test("dedupes repeated slots and sorts them by court then hour", () => {
  const result = parseBookingConfirmation(
    q("venue=dink-and-chill&date=2026-11-07&slot=2|8&slot=1|20&slot=1|19&slot=1|20"),
    SLUGS,
  )
  assert.deepEqual(result.ok && result.slots, [
    { court: 1, hour: 19 },
    { court: 1, hour: 20 },
    { court: 2, hour: 8 },
  ])
})

test("groupBlocks merges contiguous hours per court", () => {
  assert.deepEqual(
    groupBlocks([
      { court: 1, hour: 19 },
      { court: 1, hour: 20 },
      { court: 1, hour: 22 },
      { court: 2, hour: 21 },
    ]),
    [
      { court: 1, startHour: 19, endHour: 21 },
      { court: 1, startHour: 22, endHour: 23 },
      { court: 2, startHour: 21, endHour: 22 },
    ]
  )
})

test("parser court limit matches the sample court list", () => {
  const ok = (court: number) =>
    parseBookingConfirmation(q(`venue=dink-and-chill&date=2026-11-07&slot=${court}|10`), SLUGS).ok
  assert.equal(ok(SAMPLE_COURTS.length - 1), true)
  assert.equal(ok(SAMPLE_COURTS.length), false)
})
