import assert from "node:assert/strict"
import test from "node:test"
import type { ReservationResponse } from "@workspace/shared"
import {
  receiptField,
  reservationView,
  holdCountdown,
  formatHoldDeadline,
  formatReservationTime,
  formatReservationRange,
} from "./reservation-view.ts"
const reservation: ReservationResponse = {
  id: "r",
  reference: "RH-TEST",
  status: "AWAITING_PAYMENT",
  venue: {
    id: "v",
    slug: "club",
    name: "Test Club",
    timezone: "America/Los_Angeles",
    phone: "+123",
    email: "venue@example.test",
  },
  items: [],
  total: "800.00",
  holdExpiresAt: "2026-12-01T18:00:00Z",
  qrUrl: null,
  proof: { referenceNumber: null, hasReceipt: false },
  rejectionReason: null,
  submittedAt: null,
  confirmedAt: null,
  openPlay: null,
}
test("awaiting payment exposes the three steps and primary paid action", () => {
  const view = reservationView(reservation)
  assert.equal(view.showPaidAction, true)
  assert.deepEqual(view.steps, [
    "1. Scan the QR and pay the exact amount",
    "2. Add your receipt screenshot or reference number",
    "3. Tap 'I've paid' once you've paid",
  ])
})
test("countdown returns remaining time then hold-ended copy while retaining the paid action", () => {
  const end = Date.parse(reservation.holdExpiresAt!)
  assert.equal(
    holdCountdown(reservation.holdExpiresAt, end - 61_000).label,
    "1:01 remaining"
  )
  assert.match(
    holdCountdown(reservation.holdExpiresAt, end).label,
    /^Hold ended\. If you've already paid, tap 'I've paid'/
  )
  assert.equal(
    reservationView({ ...reservation, status: "EXPIRED" }).showPaidAction,
    true
  )
})
test("SLOT_TAKEN_AFTER_EXPIRY exposes contact venue details", () => {
  const view = reservationView(reservation, {
    statusCode: 409,
    code: "SLOT_TAKEN_AFTER_EXPIRY",
    message: "Taken",
    venue: reservation.venue,
  })
  assert.equal(view.title, "This slot was taken. Please contact Test Club")
  assert.deepEqual(view.contact, {
    name: "Test Club",
    phone: "+123",
    email: "venue@example.test",
  })
  assert.equal(view.showPaidAction, false)
})
test("submitted, confirmed, cancelled with reason, and expired map to their states", () => {
  assert.match(
    reservationView({ ...reservation, status: "PAYMENT_SUBMITTED" })
      .description,
    /venue will confirm/
  )
  assert.equal(
    reservationView({ ...reservation, status: "PAYMENT_SUBMITTED" }).showProof,
    true
  )
  assert.equal(
    reservationView({ ...reservation, status: "AWAITING_PAYMENT" }).showProof,
    true
  )
  assert.equal(
    reservationView({ ...reservation, status: "EXPIRED" }).showProof,
    false
  )
  assert.equal(
    reservationView({ ...reservation, status: "CONFIRMED" }).title,
    "Booking confirmed"
  )
  assert.match(
    reservationView({
      ...reservation,
      status: "CANCELLED",
      rejectionReason: "Not received",
    }).description,
    /Not received/
  )
  assert.equal(
    reservationView({ ...reservation, status: "EXPIRED" }).title,
    "This reservation expired"
  )
})
test("booking and held-until times use the reservation venue zone", () => {
  assert.equal(
    formatHoldDeadline(reservation.holdExpiresAt!, reservation.venue.timezone),
    "10:00 AM"
  )
  assert.match(
    formatReservationTime("2026-12-01T03:00:00Z", reservation.venue.timezone),
    /Nov 30/
  )
  assert.equal(
    formatHoldDeadline(reservation.holdExpiresAt!, ""),
    "Time unavailable"
  )
})
test("a booked court range splits into a venue-zone date and time span", () => {
  assert.deepEqual(
    formatReservationRange(
      "2026-12-01T03:00:00Z",
      "2026-12-01T05:00:00Z",
      reservation.venue.timezone
    ),
    { date: "Mon, Nov 30", time: "7:00 PM – 9:00 PM" }
  )
})

test("submitted payment hides the proof form once a receipt is saved", () => {
  const view = reservationView({
    ...reservation,
    status: "PAYMENT_SUBMITTED",
    proof: { referenceNumber: null, hasReceipt: true },
  })
  assert.equal(view.showProof, false)
})
test("submitted payment hides the proof form once a reference number is saved", () => {
  const view = reservationView({
    ...reservation,
    status: "PAYMENT_SUBMITTED",
    proof: { referenceNumber: "GC-1234", hasReceipt: false },
  })
  assert.equal(view.showProof, false)
})
test("saved proof can still be replaced while payment is awaited", () => {
  const view = reservationView({
    ...reservation,
    proof: { referenceNumber: "GC-1234", hasReceipt: true },
  })
  assert.equal(view.showProof, true)
})
test("a saved receipt stays shown when no new file is picked", () => {
  assert.equal(receiptField({ hasFile: false, hasReceipt: true }), "attached")
})
test("a newly picked file is shown over the saved receipt", () => {
  assert.equal(receiptField({ hasFile: true, hasReceipt: true }), "picked")
})
test("the upload box shows only when there is no file and no receipt", () => {
  assert.equal(receiptField({ hasFile: false, hasReceipt: false }), "empty")
})
