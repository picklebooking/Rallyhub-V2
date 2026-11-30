import assert from "node:assert/strict"
import test from "node:test"
import { inviteProblem, redeemFieldError } from "./invite-errors.ts"

test("each terminal invite state has its own message and cannot be retried", () => {
  const titles = new Set<string>()
  for (const code of [
    "INVITE_INVALID",
    "INVITE_EXPIRED",
    "INVITE_REVOKED",
    "INVITE_USED",
  ]) {
    const problem = inviteProblem(code)
    assert.equal(problem.recoverable, false, code)
    titles.add(problem.title)
  }
  assert.equal(titles.size, 4)
})

test("an email mismatch is recoverable by signing in with the right account", () => {
  const problem = inviteProblem("INVITE_EMAIL_MISMATCH")
  assert.equal(problem.recoverable, true)
  assert.match(problem.description, /sign in/i)
})

test("unknown, missing and prototype-key codes fall back to the generic message", () => {
  for (const code of [undefined, null, "", "NOPE", "__proto__", "toString"]) {
    const problem = inviteProblem(code)
    assert.match(problem.title, /couldn't check/i)
    assert.equal(problem.recoverable, true)
  }
})

test("a taken slug maps to the slug field only", () => {
  assert.deepEqual(redeemFieldError("SLUG_TAKEN"), {
    field: "slug",
    message: "That booking URL is taken. Try another.",
  })
  assert.equal(redeemFieldError("INVITE_USED"), null)
  assert.equal(redeemFieldError(undefined), null)
})
