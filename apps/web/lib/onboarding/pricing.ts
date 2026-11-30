import { RATE } from "../validations/payment-settings.ts"

/** Integer centavos from a money string, or null when it is not a valid rate. No floats. */
function rateToCents(value: string): number | null {
  const trimmed = value.trim()
  if (!RATE.test(trimmed)) return null
  const [whole = "0", fraction = ""] = trimmed.split(".")
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"))
}

/** "₱1,250" or "₱1,250.50" from integer centavos. */
function formatPesoCents(cents: number): string {
  const whole = Math.floor(cents / 100)
  const fraction = cents % 100
  const pesos = whole.toLocaleString("en-PH")
  return fraction === 0
    ? `₱${pesos}`
    : `₱${pesos}.${String(fraction).padStart(2, "0")}`
}

type DayRevenueInput = {
  courtCount: number
  opensAt: number
  closesAt: number
  hourlyCents: number
  /** Null when there is no evening rate. */
  eveningCents: number | null
  eveningStartsAtMinute: number
}

/** What every court earns if it is booked every opening hour of one day, in centavos. */
function fullDayCents(input: DayRevenueInput): number {
  let perCourt = 0
  for (let hour = input.opensAt; hour < input.closesAt; hour += 1) {
    const evening =
      input.eveningCents !== null && hour * 60 >= input.eveningStartsAtMinute
    perCourt += evening ? input.eveningCents! : input.hourlyCents
  }
  return perCourt * input.courtCount
}

export { formatPesoCents, fullDayCents, rateToCents }
export type { DayRevenueInput }
