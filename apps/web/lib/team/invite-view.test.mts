import assert from "node:assert/strict"
import { test } from "node:test"
import { inviteView } from "./invite-view.ts"

const open = {
  status: "OPEN",
  email: "ana@example.com",
  venueName: "Court Yard",
  businessName: "CY",
  role: "STAFF",
} as const

test("asks a signed-out visitor to sign in", () => {
  assert.equal(inviteView(open, null), "sign-in")
})

test("matches the invited email ignoring case and spaces", () => {
  assert.equal(inviteView(open, " Ana@Example.com "), "ready")
  assert.equal(inviteView(open, "bo@example.com"), "wrong-account")
})

test("a dead invite says why, whoever is signed in", () => {
  assert.equal(inviteView({ ...open, status: "EXPIRED" }, null), "expired")
  assert.equal(inviteView({ ...open, status: "REVOKED" }, null), "revoked")
  assert.equal(
    inviteView({ ...open, status: "ACCEPTED" }, "ana@example.com"),
    "accepted"
  )
  assert.equal(inviteView({ status: "INVALID" }, null), "invalid")
})
