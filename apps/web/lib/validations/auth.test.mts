import assert from "node:assert/strict"
import test from "node:test"
import { forgotPasswordSchema, resetPasswordSchema } from "./auth.ts"

test("password recovery requires a valid email", () => {
  assert.equal(forgotPasswordSchema.safeParse({ email: "bad" }).success, false)
  assert.equal(
    forgotPasswordSchema.safeParse({ email: "player@example.test" }).success,
    true
  )
})
test("new passwords follow Better Auth's 8 to 128 character bounds", () => {
  for (const length of [0, 7, 129])
    assert.equal(
      resetPasswordSchema.safeParse({ password: "x".repeat(length) }).success,
      false
    )
  for (const length of [8, 128])
    assert.equal(
      resetPasswordSchema.safeParse({ password: "x".repeat(length) }).success,
      true
    )
})
