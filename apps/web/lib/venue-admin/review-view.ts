import type { ReservationStatus } from "@workspace/shared"

type Proof = { referenceNumber: string | null; hasReceipt: boolean }

/** Short line for the admin list: what the player gave us to check. */
function proofLabel(proof: Proof): string {
  if (proof.hasReceipt && proof.referenceNumber)
    return `Receipt and reference ${proof.referenceNumber}`
  if (proof.hasReceipt) return "Receipt uploaded"
  if (proof.referenceNumber) return `Reference ${proof.referenceNumber}`
  return "No proof yet"
}

/** The admin screen shows paid-and-waiting rows first, held (unpaid) rows second. */
function pendingTabs<T extends { status: ReservationStatus }>(
  rows: readonly T[]
): { verification: T[]; held: T[] } {
  return {
    verification: rows.filter((row) => row.status === "PAYMENT_SUBMITTED"),
    held: rows.filter((row) => row.status === "AWAITING_PAYMENT"),
  }
}

/** Sidebar badge: only payments the player says they made need the admin. */
function awaitingCount(
  rows: readonly { status: ReservationStatus }[] | undefined
): number {
  return rows?.filter((row) => row.status === "PAYMENT_SUBMITTED").length ?? 0
}

function isSlotTakenError(code: string | undefined): boolean {
  return code === "SLOT_TAKEN" || code === "SLOT_TAKEN_AFTER_EXPIRY"
}

export { awaitingCount, isSlotTakenError, pendingTabs, proofLabel }
