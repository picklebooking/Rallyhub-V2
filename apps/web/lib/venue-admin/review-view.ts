type Proof = { referenceNumber: string | null; hasReceipt: boolean }

/** Short line for the admin list: what the player gave us to check. */
function proofLabel(proof: Proof): string {
  if (proof.hasReceipt && proof.referenceNumber)
    return `Receipt and reference ${proof.referenceNumber}`
  if (proof.hasReceipt) return "Receipt uploaded"
  if (proof.referenceNumber) return `Reference ${proof.referenceNumber}`
  return "No proof yet"
}

function isSlotTakenError(code: string | undefined): boolean {
  return code === "SLOT_TAKEN" || code === "SLOT_TAKEN_AFTER_EXPIRY"
}

export { isSlotTakenError, proofLabel }
