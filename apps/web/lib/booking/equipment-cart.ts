import type {
  PublicEquipmentItem,
  ReservationEquipmentRequest,
  ReservationItemRequest,
} from "@workspace/shared"

import { centavos, sumPrices } from "./money.ts"

/** Chosen units per equipment id. Zero entries are dropped. */
type EquipmentCart = Readonly<Record<string, number>>

/** Earliest start to latest end of the court items, matching the server's hold window. */
function cartWindow(
  items: readonly ReservationItemRequest[]
): { start: string; end: string } | null {
  if (!items.length) return null
  const starts = items.map((item) => Date.parse(item.start))
  if (starts.some((value) => !Number.isFinite(value))) return null
  const ends = items.map(
    (item, index) => (starts[index] ?? 0) + item.durationHours * 3_600_000
  )
  return {
    start: new Date(Math.min(...starts)).toISOString(),
    end: new Date(Math.max(...ends)).toISOString(),
  }
}

/** Sets one item's quantity within 0..available; never mutates the input. */
function setQuantity(
  cart: EquipmentCart,
  item: Pick<PublicEquipmentItem, "id" | "available">,
  quantity: number
): EquipmentCart {
  const next = Math.max(0, Math.min(Math.floor(quantity), item.available))
  const rest = Object.fromEntries(
    Object.entries(cart).filter(([id]) => id !== item.id)
  )
  return next > 0 ? { ...rest, [item.id]: next } : rest
}

/** Drops items that vanished and caps quantities to what is still free. */
function reconcileCart(
  cart: EquipmentCart,
  catalog: readonly PublicEquipmentItem[]
): EquipmentCart {
  const result: Record<string, number> = {}
  for (const item of catalog) {
    const quantity = Math.min(cart[item.id] ?? 0, item.available)
    if (quantity > 0) result[item.id] = quantity
  }
  return result
}

/**
 * Whether free units are known for the current window:
 * - `ready`: the catalog matches the selected window.
 * - `checking`: still loading, or showing the previous window's stock.
 * - `error`: the stock check failed; the player's selections are kept.
 */
type EquipmentStockStatus = "ready" | "checking" | "error"

function stockStatus(query: {
  isError: boolean
  isSuccess: boolean
  isPlaceholderData: boolean
}): EquipmentStockStatus {
  if (query.isError) return "error"
  return query.isSuccess && !query.isPlaceholderData ? "ready" : "checking"
}

/**
 * The cart checkout sends. Only stock for the current window may trim it;
 * a pending or failed check keeps the player's picks untouched.
 */
function effectiveCart(
  picked: EquipmentCart,
  catalog: readonly PublicEquipmentItem[],
  status: EquipmentStockStatus
): EquipmentCart {
  return status === "ready" ? reconcileCart(picked, catalog) : picked
}

function sameCart(left: EquipmentCart, right: EquipmentCart): boolean {
  const keys = Object.keys(left)
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => left[key] === right[key])
  )
}

/** Display-only subtotal; the server prices the reservation. */
function cartSubtotal(
  cart: EquipmentCart,
  catalog: readonly PublicEquipmentItem[]
): string {
  return sumPrices(
    catalog
      .filter((item) => (cart[item.id] ?? 0) > 0)
      .map((item) => {
        const total = centavos(item.price) * BigInt(cart[item.id] ?? 0)
        return `${total / 100n}.${String(total % 100n).padStart(2, "0")}`
      })
  )
}

function cartToRequest(cart: EquipmentCart): ReservationEquipmentRequest[] {
  return Object.entries(cart)
    .filter(([, quantity]) => quantity > 0)
    .map(([equipmentId, quantity]) => ({ equipmentId, quantity }))
}

export {
  cartSubtotal,
  cartToRequest,
  cartWindow,
  effectiveCart,
  reconcileCart,
  sameCart,
  setQuantity,
  stockStatus,
}
export type { EquipmentCart, EquipmentStockStatus }
