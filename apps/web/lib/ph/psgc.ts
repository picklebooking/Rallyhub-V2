/**
 * Philippine regions, provinces and cities/municipalities from the PSA's PSGC
 * (psgc.json, built by docs/data/psgc/build-psgc-json.py). Barangays are left out.
 */
type Region = readonly [code: string, name: string]
type Province = readonly [code: string, name: string, regionCode: string]
/** `province` is "" for cities the PSGC lists outside any province (NCR, Cebu City, Davao City...). */
type City = readonly [
  code: string,
  name: string,
  provinceCode: string,
  regionCode: string,
  kind: "C" | "M",
]
type PsgcData = {
  release: string
  regions: readonly Region[]
  provinces: readonly Province[]
  cities: readonly City[]
}
type Option = { code: string; name: string }

/** Stands in for "no province": highly urbanized and independent cities. */
const INDEPENDENT = "independent"
const NCR_CODE = "13"

const byName = (a: Option, b: Option) => a.name.localeCompare(b.name, "en")

function regionOptions(data: PsgcData): Option[] {
  return data.regions.map(([code, name]) => ({ code, name }))
}

/**
 * Provinces of a region, plus one group for its cities that sit outside any
 * province. NCR has only that group, which reads as "Metro Manila".
 */
function provinceOptions(data: PsgcData, regionCode: string): Option[] {
  const provinces = data.provinces
    .filter((province) => province[2] === regionCode)
    .map(([code, name]) => ({ code, name }))
    .sort(byName)
  const hasIndependent = data.cities.some(
    (city) => city[3] === regionCode && city[2] === ""
  )
  if (!hasIndependent) return provinces
  return [
    ...provinces,
    {
      code: INDEPENDENT,
      name:
        regionCode === NCR_CODE
          ? "Metro Manila (no province)"
          : "Highly urbanized and independent cities",
    },
  ]
}

function cityOptions(
  data: PsgcData,
  regionCode: string,
  provinceCode: string
): Option[] {
  const inGroup =
    provinceCode === INDEPENDENT
      ? (city: City) => city[3] === regionCode && city[2] === ""
      : (city: City) => city[2] === provinceCode
  return data.cities
    .filter(inGroup)
    .map(([code, name]) => ({ code, name }))
    .sort(byName)
}

let loading: Promise<PsgcData> | null = null

/** Loads the dataset once, in its own chunk, so it stays out of the main bundle. */
function loadPsgc(): Promise<PsgcData> {
  loading ??= import("./psgc.json").then(
    (module) => module.default as unknown as PsgcData
  )
  return loading
}

export {
  cityOptions,
  INDEPENDENT,
  loadPsgc,
  NCR_CODE,
  provinceOptions,
  regionOptions,
}
export type { City, Option, Province, PsgcData, Region }
