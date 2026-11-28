/** Money arithmetic stays in integer centavos; only display formatting uses division. */
export function centavos(value: string): bigint {
  const [whole = "0", fraction = ""] = value.split(".")
  return BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0").slice(0, 2))
}
export function formatPrice(value: string): string {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Number(centavos(value)) / 100)
}
export function sumPrices(values: string[]): string {
  const total = values.reduce((sum, value) => sum + centavos(value), 0n)
  return `${total / 100n}.${String(total % 100n).padStart(2, "0")}`
}
