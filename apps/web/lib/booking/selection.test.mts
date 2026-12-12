import assert from "node:assert/strict"
import { test } from "node:test"
import { selectionToItems, toggleCell, overlapsSelection } from "./selection.ts"
const rules = { minDurationHours: 1, maxDurationHours: 3 }
const cell = (hour: number, courtId = "court-a") => ({
  courtId,
  start: `2026-12-01T${String(hour).padStart(2, "0")}:00:00+08:00`,
})
test("merges consecutive hours on one court", () => {
  assert.deepEqual(selectionToItems([cell(11), cell(10)], rules), {
    items: [{ ...cell(10), durationHours: 2 }],
    errors: [],
  })
})
test("splits a gap into two items", () => {
  assert.deepEqual(selectionToItems([cell(10), cell(12)], rules).items, [
    { ...cell(10), durationHours: 1 },
    { ...cell(12), durationHours: 1 },
  ])
})
test("keeps courts separate", () => {
  assert.equal(
    selectionToItems([cell(10), cell(10, "court-b")], rules).items.length,
    2
  )
})
test("uses the cell start ISO strings unchanged, including across midnight", () => {
  const a = { courtId: "a", start: "2026-12-01T23:00:00+08:00" }
  const b = { courtId: "a", start: "2026-12-02T00:00:00+08:00" }
  assert.deepEqual(selectionToItems([a, b], rules).items, [
    { ...a, durationHours: 2 },
  ])
})
test("splits a run longer than max duration", () => {
  assert.deepEqual(
    selectionToItems(
      [10, 11, 12, 13].map((h) => cell(h)),
      rules
    ).items,
    [
      { ...cell(10), durationHours: 3 },
      { ...cell(13), durationHours: 1 },
    ]
  )
})
test("reports a run shorter than min duration", () => {
  const result = selectionToItems([cell(10)], { ...rules, minDurationHours: 2 })
  assert.equal(result.errors.length, 1)
  assert.match(result.errors[0]!, /at least 2 consecutive hours/)
  assert.equal(result.items.length, 0)
})
test("the final selectable hour alone is rejected, but 20:00–22:00 is valid", () => {
  const twoHourRules = { ...rules, minDurationHours: 2 }
  const finalHour = selectionToItems([cell(21)], twoHourRules)
  assert.deepEqual(finalHour.items, [])
  assert.match(finalHour.errors[0]!, /at least 2 consecutive hours/)
  assert.deepEqual(selectionToItems([cell(20), cell(21)], twoHourRules), {
    items: [{ ...cell(20), durationHours: 2 }],
    errors: [],
  })
})
test("partitions long runs without leaving an undersized tail", () => {
  const result = selectionToItems(
    [10, 11, 12, 13].map((h) => cell(h)),
    { ...rules, minDurationHours: 2 }
  )
  assert.deepEqual(
    result.items.map((i) => i.durationHours),
    [2, 2]
  )
  assert.deepEqual(result.errors, [])
})
test("deduplicates selected cells and rejects malformed starts", () => {
  assert.equal(
    selectionToItems([cell(10), cell(10)], rules).items[0]?.durationHours,
    1
  )
  assert.equal(
    selectionToItems([{ courtId: "a", start: "bad" }], rules).errors.length,
    1
  )
})

const half = { courtId: "court-a", start: "2026-12-01T10:30:00+08:00" }
test("overlap guards block only conflicting cells on the same court and allow removal", () => {
  assert.equal(overlapsSelection([cell(10)], half), true)
  assert.equal(overlapsSelection([cell(10)], cell(10)), false)
  assert.equal(overlapsSelection([cell(10)], cell(11)), false)
  assert.equal(overlapsSelection([cell(10)], { ...half, courtId: "b" }), false)
  assert.deepEqual(toggleCell([cell(10)], half), [cell(10)])
  assert.deepEqual(toggleCell([cell(10)], cell(10)), [])
  assert.deepEqual(toggleCell(toggleCell([cell(10)], cell(10)), half), [half])
})
test("supplied overlapping starts keep the earlier tile before joining a run", () => {
  assert.deepEqual(selectionToItems([half, cell(11), cell(10)], rules), {
    items: [{ ...cell(10), durationHours: 2 }],
    errors: [],
  })
  const next = { ...half, start: "2026-12-01T11:30:00+08:00" }
  assert.deepEqual(selectionToItems([next, half], rules).items, [
    { ...half, durationHours: 2 },
  ])
})
