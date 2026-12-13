import assert from "node:assert/strict"
import { test } from "node:test"
import {
  EXPIRY_DAYS,
  ownerInviteDefaults,
  ownerInviteSchema,
  toCreateInviteRequest,
} from "./owner-invite.ts"

test("defaults to a fourteen day invite", () => {
  assert.deepEqual(ownerInviteDefaults, {
    email: "",
    note: "",
    expiresInDays: "14",
  })
  for (const expiresInDays of EXPIRY_DAYS) {
    assert.equal(
      ownerInviteSchema.safeParse({ ...ownerInviteDefaults, expiresInDays })
        .success,
      true
    )
  }
  assert.equal(
    ownerInviteSchema.safeParse({ ...ownerInviteDefaults, expiresInDays: "15" })
      .success,
    false
  )
})
test("omits blank email and note", () => {
  assert.deepEqual(
    toCreateInviteRequest({ email: "  ", note: "  ", expiresInDays: "14" }),
    { expiresInDays: 14 }
  )
})
test("trims and lowercases the email and trims the note", () => {
  const values = {
    ...ownerInviteDefaults,
    email: " Jef@Example.COM ",
    note: " Owner ",
  }
  assert.equal(ownerInviteSchema.parse(values).email, "jef@example.com")
  assert.deepEqual(toCreateInviteRequest(values), {
    email: "jef@example.com",
    note: "Owner",
    expiresInDays: 14,
  })
})
test("rejects a bad email", () => {
  const result = ownerInviteSchema.safeParse({
    ...ownerInviteDefaults,
    email: "jef@",
  })
  assert.equal(result.success, false)
  if (!result.success) assert.deepEqual(result.error.issues[0]?.path, ["email"])
})
test("limits the note to 500 characters", () => {
  assert.equal(
    ownerInviteSchema.safeParse({
      ...ownerInviteDefaults,
      note: "x".repeat(500),
    }).success,
    true
  )
  const result = ownerInviteSchema.safeParse({
    ...ownerInviteDefaults,
    note: "x".repeat(501),
  })
  assert.equal(result.success, false)
  if (!result.success) assert.deepEqual(result.error.issues[0]?.path, ["note"])
})
