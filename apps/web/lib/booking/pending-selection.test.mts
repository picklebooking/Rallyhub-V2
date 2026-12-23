import assert from "node:assert/strict"
import test from "node:test"
import {
  clearPendingSelection,
  savePendingSelection,
  readPendingSelection,
  reconcileSelection,
  canOfferOpenPlay,
} from "./pending-selection.ts"
const cells = [
  { courtId: "court-a", start: "2026-12-01T10:00:00+08:00" },
  { courtId: "court-a", start: "2026-12-01T11:00:00+08:00" },
]
const pending = {
  slug: "the-baseline-club",
  date: "2026-12-01",
  cells,
  equipment: { paddle: 2 },
  openPlay: true,
}
const savedAt = Date.parse("2026-11-30T10:00:00Z")
const HOUR = 3_600_000
/** Runs `body` with a fake localStorage, which every tab of a browser shares. */
function withStorage(storage: PropertyDescriptor, body: () => void): void {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage")
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    ...storage,
  })
  try {
    body()
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor)
    else Reflect.deleteProperty(globalThis, "localStorage")
  }
}
function memoryStorage(memory = new Map<string, string>()): PropertyDescriptor {
  return {
    value: {
      setItem: (k: string, v: string) => memory.set(k, v),
      getItem: (k: string) => memory.get(k) ?? null,
      removeItem: (k: string) => memory.delete(k),
    },
  }
}
test("courts, rentals and Open Play are readable from another tab", () => {
  withStorage(memoryStorage(), () => {
    savePendingSelection(pending, savedAt)
    assert.deepEqual(
      readPendingSelection(pending.slug, savedAt + HOUR),
      pending
    )
  })
})
test("a pending selection expires after two hours", () => {
  withStorage(memoryStorage(), () => {
    savePendingSelection(pending, savedAt)
    assert.deepEqual(
      readPendingSelection(pending.slug, savedAt + 2 * HOUR),
      pending
    )
    assert.equal(
      readPendingSelection(pending.slug, savedAt + 2 * HOUR + 1),
      null
    )
  })
})
test("a cleared selection is not restored", () => {
  withStorage(memoryStorage(), () => {
    savePendingSelection(pending, savedAt)
    clearPendingSelection(pending.slug, pending.date, savedAt)
    assert.equal(readPendingSelection(pending.slug, savedAt), null)
  })
})
test("saving picks at a second venue keeps the first venue's picks", () => {
  withStorage(memoryStorage(), () => {
    const other = { ...pending, slug: "other-club" }
    savePendingSelection(pending, savedAt)
    savePendingSelection(other, savedAt)
    assert.deepEqual(readPendingSelection(pending.slug, savedAt), pending)
    assert.deepEqual(readPendingSelection(other.slug, savedAt), other)
  })
})
test("booking one venue leaves picks saved for another", () => {
  withStorage(memoryStorage(), () => {
    savePendingSelection(pending, savedAt)
    clearPendingSelection("other-club", pending.date, savedAt)
    assert.deepEqual(readPendingSelection(pending.slug, savedAt), pending)
  })
})
test("booking another day leaves the picks saved for this one", () => {
  withStorage(memoryStorage(), () => {
    savePendingSelection(pending, savedAt)
    clearPendingSelection(pending.slug, "2026-12-02", savedAt)
    assert.deepEqual(readPendingSelection(pending.slug, savedAt), pending)
  })
})
test("tampered rental quantities are ignored", () => {
  const memory = new Map<string, string>()
  withStorage(memoryStorage(memory), () => {
    savePendingSelection(pending, savedAt)
    for (const [key, raw] of memory)
      memory.set(key, raw.replace('"paddle":2', '"paddle":-2'))
    assert.equal(readPendingSelection(pending.slug, savedAt), null)
  })
})
test("denied storage never throws", () => {
  const denied = {
    get: () => {
      throw new Error("denied")
    },
  }
  withStorage(denied, () => {
    assert.doesNotThrow(() => savePendingSelection(pending, savedAt))
    assert.equal(readPendingSelection(pending.slug, savedAt), null)
  })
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
