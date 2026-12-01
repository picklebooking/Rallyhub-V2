import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"
import {
  cityOptions,
  INDEPENDENT,
  NCR_CODE,
  provinceOptions,
  regionOptions,
  type PsgcData,
} from "./psgc.ts"

const data = JSON.parse(
  readFileSync(new URL("./psgc.json", import.meta.url), "utf8")
) as PsgcData

const names = (options: Array<{ name: string }>) =>
  options.map((option) => option.name)

test("dataset has the expected shape and no duplicate codes", () => {
  assert.equal(data.regions.length, 18)
  assert.equal(data.provinces.length, 82)
  assert.ok(data.cities.length > 1600)
  for (const list of [data.regions, data.provinces, data.cities]) {
    const codes = list.map((row) => row[0])
    assert.equal(new Set(codes).size, codes.length)
  }
  // Includes the Negros Island Region.
  assert.ok(
    names(regionOptions(data)).some((name) => name.startsWith("Negros Island"))
  )
})

test("NCR has one province-level choice and lists its cities under it", () => {
  const provinces = provinceOptions(data, NCR_CODE)
  assert.deepEqual(provinces, [
    { code: INDEPENDENT, name: "Metro Manila (no province)" },
  ])
  const cities = names(cityOptions(data, NCR_CODE, INDEPENDENT))
  assert.ok(cities.includes("Makati City"))
  assert.ok(cities.includes("Manila City"))
  assert.ok(cities.includes("Pasig City") && cities.includes("Pateros"))
})

test("highly urbanized cities are reachable under their region", () => {
  // Cebu City is not in Cebu province in the PSGC, so it sits in the independent group.
  const visayas = provinceOptions(data, "07")
  assert.equal(visayas.at(-1)?.code, INDEPENDENT)
  assert.ok(names(cityOptions(data, "07", INDEPENDENT)).includes("Cebu City"))
  const cebu = visayas.find((province) => province.name === "Cebu")
  assert.ok(cebu)
  const inCebu = names(cityOptions(data, "07", cebu.code))
  assert.ok(inCebu.includes("Talisay City") || inCebu.length > 40)
  assert.equal(inCebu.includes("Cebu City"), false)
})

test("Negros Island Region lists its provinces", () => {
  const provinces = provinceOptions(data, "18")
  assert.ok(names(provinces).includes("Negros Occidental"))
})

test("names are cleaned: no footnote marks, 'City of X' reads 'X City'", () => {
  const all = data.cities.map((city) => city[1])
  assert.equal(
    all.some((name) => /[a-z]\//.test(name)),
    false
  )
  assert.equal(
    all.some((name) => name.startsWith("City of ")),
    false
  )
  assert.ok(all.includes("Lucena City"))
})

test("options are sorted by name", () => {
  const list = names(cityOptions(data, "07", INDEPENDENT))
  assert.deepEqual(
    list,
    [...list].sort((a, b) => a.localeCompare(b, "en"))
  )
})
