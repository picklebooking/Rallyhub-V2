import assert from "node:assert/strict"
import test from "node:test"

import { isSlotTakenError, proofLabel } from "./review-view.ts"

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

test("recognises the slot-taken conflict from confirm", () => {
  assert.equal(isSlotTakenError("SLOT_TAKEN_AFTER_EXPIRY"), true)
  assert.equal(isSlotTakenError("SLOT_TAKEN"), true)
  assert.equal(isSlotTakenError("INVALID_TRANSITION"), false)
  assert.equal(isSlotTakenError(undefined), false)
})
