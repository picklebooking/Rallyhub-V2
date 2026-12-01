import assert from "node:assert/strict"
import test from "node:test"
import { venueSettingsSchema } from "./venue-settings.ts"

const values = {
  name: "Test venue",
  description: "",
  address: "",
  city: "",
  amenities: [],
  phone: "",
  email: "",
  website: "",
  latitude: null,
  longitude: null,
}

test("settings allow removing a pin and saving valid coordinates including zero", () => {
  for (const coordinates of [
    { latitude: null, longitude: null },
    { latitude: 10.3157, longitude: 123.8854 },
    { latitude: 0, longitude: 0 },
    { latitude: -90, longitude: 180 },
  ]) {
    const parsed = venueSettingsSchema.parse({ ...values, ...coordinates })
    assert.equal(parsed.latitude, coordinates.latitude)
    assert.equal(parsed.longitude, coordinates.longitude)
  }
})

test("settings reject incomplete pins and identify the missing coordinate", () => {
  for (const name of ["latitude", "longitude"] as const) {
    const result = venueSettingsSchema.safeParse({ ...values, latitude: 0, longitude: 0, [name]: null })
    assert.equal(result.success, false)
    if (!result.success) assert.deepEqual(result.error.issues[0]?.path, [name])
  }
})

test("settings reject out-of-range and non-finite coordinates", () => {
  for (const coordinates of [
    { latitude: -91, longitude: 0 },
    { latitude: 91, longitude: 0 },
    { latitude: 0, longitude: -181 },
    { latitude: 0, longitude: 181 },
    { latitude: NaN, longitude: 0 },
    { latitude: 0, longitude: Infinity },
  ]) {
    assert.equal(venueSettingsSchema.safeParse({ ...values, ...coordinates }).success, false)
  }
})
