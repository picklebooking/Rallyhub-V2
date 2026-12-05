import assert from "node:assert/strict"
import test from "node:test"

import {
  equipmentDefaults,
  equipmentSchema,
  toEquipmentRequest,
} from "./equipment.ts"

const valid = {
  name: "Pro paddle",
  description: "",
  price: "150",
  quantity: "6",
  isActive: true,
}

test("accepts a valid item, including a free one with no stock", () => {
  assert.equal(equipmentSchema.safeParse(valid).success, true)
  assert.equal(
    equipmentSchema.safeParse({ ...valid, price: "0", quantity: "0" }).success,
    true
  )
})

test("rejects blank names, bad prices and non-whole quantities", () => {
  const bad: Partial<typeof valid>[] = [
    { name: "   " },
    { name: "x".repeat(81) },
    { price: "-1" },
    { price: "abc" },
    { price: "1.005" },
    { price: "" },
    { quantity: "1.5" },
    { quantity: "-1" },
    { quantity: "" },
    { quantity: "10001" },
    { description: "x".repeat(281) },
  ]
  for (const patch of bad)
    assert.equal(
      equipmentSchema.safeParse({ ...valid, ...patch }).success,
      false,
      `${JSON.stringify(patch)} should be rejected`
    )
})

test("builds the API request with a 2-decimal price and a null empty description", () => {
  assert.deepEqual(
    toEquipmentRequest({
      ...valid,
      name: "  Pro   paddle ",
      price: "007.5",
      description: "  ",
    }),
    {
      name: "Pro paddle",
      description: null,
      price: "7.50",
      quantity: 6,
      isActive: true,
    }
  )
})

test("prefills the form from an item", () => {
  assert.deepEqual(
    equipmentDefaults({
      id: "a",
      venueId: "v",
      name: "Balls",
      description: null,
      price: "40.00",
      quantity: 12,
      isActive: false,
      createdAt: "",
      updatedAt: "",
    }),
    {
      name: "Balls",
      description: "",
      price: "40.00",
      quantity: "12",
      isActive: false,
    }
  )
})
