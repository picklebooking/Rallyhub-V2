import assert from "node:assert/strict"
import test from "node:test"
import { reservationProofSchema } from "./reservation-proof.ts"
test("requires one of reference or file", () => {
  assert.equal(reservationProofSchema.safeParse({}).success, false)
  assert.equal(
    reservationProofSchema.safeParse({ referenceNumber: "   " }).success,
    false
  )
  assert.equal(
    reservationProofSchema.safeParse({
      file: new File(["img"], "receipt.png", { type: "image/png" }),
    }).success,
    true
  )
})
test("rejects pdf, empty images, and files over 5MB", () => {
  for (const file of [
    new File(["pdf"], "receipt.pdf", { type: "application/pdf" }),
    new File([], "empty.png", { type: "image/png" }),
    new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.png", {
      type: "image/png",
    }),
  ])
    assert.equal(reservationProofSchema.safeParse({ file }).success, false)
})
test("trims reference, enforcing 4 to 64 characters", () => {
  assert.equal(
    reservationProofSchema.parse({ referenceNumber: "  ABCD  " })
      .referenceNumber,
    "ABCD"
  )
  assert.equal(
    reservationProofSchema.safeParse({ referenceNumber: "ABC" }).success,
    false
  )
  assert.equal(
    reservationProofSchema.safeParse({ referenceNumber: "x".repeat(65) })
      .success,
    false
  )
})
