import assert from "node:assert/strict"
import test from "node:test"

import {
  awaitingCount,
  isSlotTakenError,
  pendingTabs,
  proofLabel,
} from "./review-view.ts"

const base = {
  proof: { referenceNumber: null, hasReceipt: false },
  needsProof: true,
}

test("labels proof: needs proof, reference only, receipt only, both", () => {
  assert.equal(proofLabel(base.proof), "No proof yet")
  assert.equal(
    proofLabel({ referenceNumber: "GC-1234", hasReceipt: false }),
    "Reference GC-1234"
  )
  assert.equal(
    proofLabel({ referenceNumber: null, hasReceipt: true }),
    "Receipt uploaded"
  )
  assert.equal(
    proofLabel({ referenceNumber: "GC-1234", hasReceipt: true }),
    "Receipt and reference GC-1234"
  )
})

test("tabs split submitted payments from held reservations", () => {
  const rows = [
    { reference: "A", status: "PAYMENT_SUBMITTED" },
    { reference: "B", status: "AWAITING_PAYMENT" },
    { reference: "C", status: "PAYMENT_SUBMITTED" },
    { reference: "D", status: "CONFIRMED" },
  ] as const
  const tabs = pendingTabs([...rows])
  assert.deepEqual(
    tabs.verification.map((r) => r.reference),
    ["A", "C"]
  )
  assert.deepEqual(
    tabs.held.map((r) => r.reference),
    ["B"]
  )
})

test("awaiting count counts only payment-submitted rows", () => {
  assert.equal(
    awaitingCount([
      { status: "PAYMENT_SUBMITTED" },
      { status: "AWAITING_PAYMENT" },
      { status: "PAYMENT_SUBMITTED" },
    ]),
    2
  )
  assert.equal(awaitingCount(undefined), 0)
})

test("recognises the slot-taken conflict from confirm", () => {
  assert.equal(isSlotTakenError("SLOT_TAKEN_AFTER_EXPIRY"), true)
  assert.equal(isSlotTakenError("SLOT_TAKEN"), true)
  assert.equal(isSlotTakenError("INVALID_TRANSITION"), false)
  assert.equal(isSlotTakenError(undefined), false)
})
