import assert from "node:assert/strict"
import { test } from "node:test"
import {
  businessLabel,
  inviteCounts,
  inviteFailure,
  inviteLink,
  inviteRef,
  INVITE_STATUS,
} from "./owner-invites.ts"

test("builds an invite link from the current origin", () => {
  assert.equal(
    inviteLink("https://rallyhub-two.vercel.app", "/onboard?invite=abc"),
    "https://rallyhub-two.vercel.app/onboard?invite=abc"
  )
})
test("classifies access loss, uncertain writes and rejected writes", () => {
  assert.equal(inviteFailure(401), "signed-out")
  assert.equal(inviteFailure(403), "forbidden")
  for (const code of [null, 408, 500, 503, 504])
    assert.equal(inviteFailure(code), "uncertain")
  for (const code of [400, 409, 429])
    assert.equal(inviteFailure(code), "rejected")
})
test("defines the invite labels and tones", () => {
  assert.deepEqual(INVITE_STATUS, {
    UNUSED: { label: "Waiting", tone: "info" },
    REDEEMED: { label: "Used", tone: "ok" },
    EXPIRED: { label: "Expired", tone: "neutral" },
    REVOKED: { label: "Revoked", tone: "bad" },
  })
})
test("counts every status including absent statuses", () => {
  assert.deepEqual(inviteCounts([]), {
    UNUSED: 0,
    REDEEMED: 0,
    EXPIRED: 0,
    REVOKED: 0,
  })
  assert.deepEqual(
    inviteCounts([
      { status: "UNUSED" },
      { status: "UNUSED" },
      { status: "REDEEMED" },
    ]),
    { UNUSED: 2, REDEEMED: 1, EXPIRED: 0, REVOKED: 0 }
  )
})
test("labels redeemed businesses and handles deleted businesses", () => {
  assert.equal(
    businessLabel({
      status: "REDEEMED",
      tenant: { id: "tenant", name: "Rally" },
    }),
    "Rally"
  )
  assert.equal(
    businessLabel({ status: "REDEEMED", tenant: null }),
    "Business removed"
  )
  for (const status of ["UNUSED", "EXPIRED", "REVOKED"] as const) {
    assert.equal(businessLabel({ status, tenant: null }), "—")
  }
})

test("shows a short id that tells look-alike invites apart", () => {
  assert.equal(inviteRef("cm0abcdef123456"), "#123456")
})
