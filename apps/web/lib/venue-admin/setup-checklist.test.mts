import assert from "node:assert/strict"
import test from "node:test"
import {
  profileProgress,
  setupSteps,
  setupSummary,
  showLiveNotice,
} from "./setup-checklist.ts"

test("a brand new venue has all three steps open, each linking to its page", () => {
  const steps = setupSteps({ activeCourts: 0, hourlyRate: null, hasQr: false })
  assert.deepEqual(
    steps.map((s) => [s.id, s.done, s.path]),
    [
      ["courts", false, "/venue-admin/courts"],
      ["rates", false, "/venue-admin/rates"],
      ["qr", false, "/venue-admin/payments/settings"],
    ]
  )
  assert.deepEqual(setupSummary(steps), { done: 0, total: 3, complete: false })
})

test("each step completes independently, in any order", () => {
  const done = (i: Parameters<typeof setupSteps>[0]) =>
    setupSteps(i)
      .filter((s) => s.done)
      .map((s) => s.id)
  assert.deepEqual(done({ activeCourts: 1, hourlyRate: null, hasQr: false }), [
    "courts",
  ])
  assert.deepEqual(
    done({ activeCourts: 0, hourlyRate: "800.00", hasQr: false }),
    ["rates"]
  )
  assert.deepEqual(done({ activeCourts: 0, hourlyRate: null, hasQr: true }), [
    "qr",
  ])
})

test("a blank rate does not count as set", () => {
  const rates = (hourlyRate: string | null) =>
    setupSteps({ activeCourts: 1, hourlyRate, hasQr: true }).find(
      (s) => s.id === "rates"
    )
  assert.equal(rates("")?.done, false)
  assert.equal(rates("  ")?.done, false)
  assert.equal(rates("500.00")?.done, true)
})

test("all three done means complete", () => {
  const steps = setupSteps({
    activeCourts: 2,
    hourlyRate: "800.00",
    hasQr: true,
  })
  assert.deepEqual(setupSummary(steps), { done: 3, total: 3, complete: true })
})

test("the live notice shows once, only after watching the venue wait", () => {
  assert.equal(
    showLiveNotice("ACTIVE", { sawPending: true, dismissed: false }),
    true
  )
  assert.equal(
    showLiveNotice("ACTIVE", { sawPending: true, dismissed: true }),
    false
  )
  // A venue that was never seen pending (e.g. created active) gets no message.
  assert.equal(
    showLiveNotice("ACTIVE", { sawPending: false, dismissed: false }),
    false
  )
  for (const status of ["PENDING", "SUSPENDED", "INACTIVE"])
    assert.equal(
      showLiveNotice(status, { sawPending: true, dismissed: false }),
      false,
      status
    )
})

test("profile progress counts the cover photo and names the first open step", () => {
  const base = { activeCourts: 2, hourlyRate: "300", hasQr: true }
  assert.deepEqual(profileProgress({ ...base, hasCover: false }), {
    done: 3,
    total: 4,
    next: "add venue photos to your public page",
  })
  assert.deepEqual(profileProgress({ ...base, hasCover: true }), {
    done: 4,
    total: 4,
    next: null,
  })
})
