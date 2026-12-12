import assert from "node:assert/strict"
import test from "node:test"
import {
  savePendingSelection,
  readPendingSelection,
  reconcileSelection,
  canOfferOpenPlay,
} from "./pending-selection.ts"
const cells = [
  { courtId: "court-a", start: "2026-12-01T10:00:00+08:00" },
  { courtId: "court-a", start: "2026-12-01T11:00:00+08:00" },
]
test("pending selection survives a round trip and tolerates denied storage", () => {
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage"
  )
  const memory = new Map<string, string>()
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      setItem: (k: string, v: string) => memory.set(k, v),
      getItem: (k: string) => memory.get(k) ?? null,
      removeItem: (k: string) => memory.delete(k),
    },
  })
  try {
    savePendingSelection("the-baseline-club", "2026-12-01", cells)
    assert.deepEqual(readPendingSelection(), {
      slug: "the-baseline-club",
      date: "2026-12-01",
      cells,
    })
    const half = { courtId: "court-a", start: "2026-12-01T07:30:00+08:00" }
    savePendingSelection("the-baseline-club", "2026-12-01", [half])
    assert.deepEqual(readPendingSelection()?.cells, [half])
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      get: () => {
        throw new Error("denied")
      },
    })
    assert.doesNotThrow(() =>
      savePendingSelection("the-baseline-club", "2026-12-01", cells)
    )
    assert.equal(readPendingSelection(), null)
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, "sessionStorage", descriptor)
    else Reflect.deleteProperty(globalThis, "sessionStorage")
  }
})
test("resume drops taken cells and names them", () => {
  const result = reconcileSelection(cells, {
    timezone: "Asia/Manila",
    courts: [
      {
        courtId: "court-a",
        name: "Court A",
        slots: [
          { start: cells[0]!.start, state: "held" },
          { start: cells[1]!.start, state: "available" },
        ],
      },
    ],
  })
  assert.deepEqual(result.cells, [cells[1]])
  assert.match(result.dropped[0]!, /Court A.*10:00/)
})
test("open play option hidden for two courts and for a gap", () => {
  const rules = { minDurationHours: 1, maxDurationHours: 4 }
  assert.equal(canOfferOpenPlay(cells, rules), true)
  assert.equal(
    canOfferOpenPlay([cells[0]!, { ...cells[1]!, courtId: "court-b" }], rules),
    false
  )
  assert.equal(
    canOfferOpenPlay(
      [cells[0]!, { ...cells[1]!, start: "2026-12-01T12:00:00+08:00" }],
      rules
    ),
    false
  )
})

test("resume keeps the earlier of overlapping available cells, including across midnight", () => {
  for (const [early, late] of [
    ["2026-12-01T07:00:00+08:00", "2026-12-01T07:30:00+08:00"],
    ["2026-12-01T23:30:00+08:00", "2026-12-02T00:00:00+08:00"],
  ]) {
    const cells = [late, early].map((start) => ({ courtId: "court-a", start }))
    const availability: Parameters<typeof reconcileSelection>[1] = {
      timezone: "Asia/Manila",
      courts: [
        {
          courtId: "court-a",
          name: "Court A",
          slots: cells.map((cell) => ({
            start: cell.start,
            state: "available" as const,
          })),
        },
      ],
    }
    const result = reconcileSelection(cells, availability)
    assert.deepEqual(result.cells, [{ courtId: "court-a", start: early }])
    assert.equal(result.dropped.length, 1)
    availability.courts[0]!.slots[1]!.state = "held"
    assert.deepEqual(reconcileSelection(cells, availability).cells, [
      { courtId: "court-a", start: late },
    ])
  }
})
