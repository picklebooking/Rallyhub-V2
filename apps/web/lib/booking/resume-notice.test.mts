import assert from "node:assert/strict"
import test from "node:test"
import { resumeNoticeText, shortRentals } from "./resume-notice.ts"

const paddle = { id: "paddle", name: "Paddle", available: 1 }

test("a rental with fewer units than saved is named with what is left", () => {
  assert.deepEqual(shortRentals({ paddle: 4 }, [paddle], "ready"), [
    "Paddle (1 of 4 left)",
  ])
})
test("a sold-out rental says none are left", () => {
  assert.deepEqual(
    shortRentals({ paddle: 4 }, [{ ...paddle, available: 0 }], "ready"),
    ["Paddle (none left)"]
  )
})
test("rentals the venue stopped offering are reported once", () => {
  assert.deepEqual(shortRentals({ paddle: 4, balls: 1 }, [], "ready"), [
    "some rentals are no longer offered",
  ])
})
test("rentals still in stock are not reported", () => {
  assert.deepEqual(shortRentals({ paddle: 1 }, [paddle], "ready"), [])
})
test("rentals are not judged until stock for the window is known", () => {
  assert.deepEqual(shortRentals({ paddle: 4 }, [], "checking"), [])
  assert.deepEqual(shortRentals({ paddle: 4 }, [], "error"), [])
})
test("everything restored says the selection is ready", () => {
  assert.equal(
    resumeNoticeText({ kind: "restored", dropped: [] }, []),
    "Your selection is ready. Review it, then reserve."
  )
})
test("changed rentals are never called ready", () => {
  const text = resumeNoticeText({ kind: "restored", dropped: [] }, [
    "Paddle (1 of 4 left)",
  ])
  assert.match(text, /Paddle \(1 of 4 left\)/)
  assert.doesNotMatch(text, /is ready/)
})
test("taken courts and changed rentals are both named", () => {
  const text = resumeNoticeText(
    { kind: "restored", dropped: ["Court A · 10:00 AM"] },
    ["Paddle (none left)"]
  )
  assert.match(text, /No longer available: Court A · 10:00 AM\./)
  assert.match(text, /Paddle \(none left\)/)
})
test("a failed restore asks the player to pick again", () => {
  assert.match(resumeNoticeText({ kind: "failed" }, []), /Couldn't restore/)
})
