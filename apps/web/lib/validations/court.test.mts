import assert from "node:assert/strict"
import test from "node:test"

import { courtDefaults, courtFormSchema, toCourtInput } from "./court.ts"

const base = {
  name: "Court 1",
  placement: "",
  isPremium: false,
  hourlyRate: "",
  eveningRate: "",
} as const

test("accepts a standard court and sends no rates", () => {
  const values = courtFormSchema.parse({ ...base, hourlyRate: "900" })
  assert.deepEqual(toCourtInput(values), {
    name: "Court 1",
    placement: null,
    isPremium: false,
    hourlyRate: null,
    eveningRate: null,
  })
})

test("sends a premium court's own rates with two decimals", () => {
  const values = courtFormSchema.parse({
    ...base,
    placement: "INDOOR",
    isPremium: true,
    hourlyRate: "1200",
    eveningRate: "1500.5",
  })
  assert.deepEqual(toCourtInput(values), {
    name: "Court 1",
    placement: "INDOOR",
    isPremium: true,
    hourlyRate: "1200.00",
    eveningRate: "1500.50",
  })
})

test("lets a premium court keep the venue rate", () => {
  const values = courtFormSchema.parse({ ...base, isPremium: true })
  assert.equal(toCourtInput(values).hourlyRate, null)
})

test("rejects a bad rate, or an evening rate with no day rate", () => {
  const premium = { ...base, isPremium: true }
  assert.equal(
    courtFormSchema.safeParse({ ...premium, hourlyRate: "0" }).success,
    false
  )
  assert.equal(
    courtFormSchema.safeParse({ ...premium, eveningRate: "900" }).success,
    false
  )
})

test("fills the form from a saved court", () => {
  assert.deepEqual(
    courtDefaults({
      name: "Court 2",
      placement: "OUTDOOR",
      isPremium: true,
      hourlyRate: "1200.00",
      eveningRate: null,
    }),
    {
      name: "Court 2",
      placement: "OUTDOOR",
      isPremium: true,
      hourlyRate: "1200.00",
      eveningRate: "",
    }
  )
  assert.equal(courtDefaults().isPremium, false)
})
