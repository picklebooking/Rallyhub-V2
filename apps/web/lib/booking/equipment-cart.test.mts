import assert from "node:assert/strict"
import test from "node:test"

import {
  cartSubtotal,
  cartToRequest,
  cartWindow,
  reconcileCart,
  sameCart,
  setQuantity,
} from "./equipment-cart.ts"

const paddle = {
  id: "p",
  name: "Paddle",
  description: null,
  price: "75.25",
  available: 2,
}
const balls = { ...paddle, id: "b", name: "Balls", price: "40", available: 5 }

test("cart window spans the earliest start to the latest end", () => {
  assert.deepEqual(
    cartWindow([
      { courtId: "a", start: "2026-12-10T18:00:00+08:00", durationHours: 1 },
      { courtId: "b", start: "2026-12-10T16:00:00+08:00", durationHours: 2 },
    ]),
    { start: "2026-12-10T08:00:00.000Z", end: "2026-12-10T11:00:00.000Z" }
  )
  assert.equal(cartWindow([]), null)
})

test("quantities stay within 0 and the free units", () => {
  let cart = setQuantity({}, paddle, 5)
  assert.deepEqual(cart, { p: 2 })
  cart = setQuantity(cart, paddle, 0)
  assert.deepEqual(cart, {})
  assert.deepEqual(setQuantity({}, paddle, -1), {})
})

test("reconcile drops missing items and caps to what is still free", () => {
  assert.deepEqual(
    reconcileCart({ p: 2, b: 3, gone: 1 }, [
      { ...paddle, available: 1 },
      balls,
    ]),
    { p: 1, b: 3 }
  )
  assert.equal(sameCart({ p: 1 }, { p: 1 }), true)
  assert.equal(sameCart({ p: 1 }, { p: 2 }), false)
  assert.equal(sameCart({}, { p: 1 }), false)
})

test("subtotal is exact in centavos and the request skips zero lines", () => {
  assert.equal(cartSubtotal({ p: 2, b: 1 }, [paddle, balls]), "190.50")
  assert.equal(cartSubtotal({}, [paddle]), "0.00")
  assert.deepEqual(cartToRequest({ p: 2, b: 0 }), [
    { equipmentId: "p", quantity: 2 },
  ])
})
