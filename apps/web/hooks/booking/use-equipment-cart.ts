"use client"

import { useMemo, useState } from "react"
import type {
  PublicEquipmentItem,
  ReservationItemRequest,
} from "@workspace/shared"

import { usePublicEquipment } from "@/hooks/public/use-public-equipment"
import {
  cartSubtotal,
  cartToRequest,
  cartWindow,
  effectiveCart,
  setQuantity,
  stockStatus,
  type EquipmentCart,
  type EquipmentStockStatus,
} from "@/lib/booking/equipment-cart"

const NO_ITEMS: readonly PublicEquipmentItem[] = []

/**
 * Optional rentals for the current court selection. Free units follow the
 * selected time window; the cart is trimmed when stock drops, but only by a
 * stock result for the current window. A failed or pending check never
 * empties the cart, and checkout waits while rentals are unverified.
 */
export function useEquipmentCart(
  slug: string,
  items: readonly ReservationItemRequest[],
  restored: { equipment: EquipmentCart } | null = null
) {
  const window = cartWindow(items)
  const query = usePublicEquipment(slug, window)
  const [picked, setPicked] = useState<EquipmentCart>({})
  const [applied, setApplied] = useState(restored)
  // Adjust state while rendering (not in an effect) when saved picks come back.
  if (restored !== applied) {
    setApplied(restored)
    if (restored) setPicked(restored.equipment)
  }
  const catalog = query.data?.enabled ? query.data.items : NO_ITEMS
  const offered = !!query.data?.enabled && catalog.length > 0
  const status: EquipmentStockStatus = stockStatus(query)
  // Derived, not synced: once stock for this window is known, the cart never
  // holds more than is free. Until then the player's picks stay untouched.
  const cart = useMemo(
    () => effectiveCart(picked, catalog, status),
    [picked, catalog, status]
  )
  const subtotal = useMemo(() => cartSubtotal(cart, catalog), [cart, catalog])
  const hasItems = Object.keys(cart).length > 0

  return {
    query,
    catalog,
    offered,
    status,
    cart,
    subtotal,
    hasItems,
    /** Rentals are selected but not yet confirmed free for this window. */
    unverified: hasItems && status !== "ready",
    request: cartToRequest(cart),
    setQuantity: (item: PublicEquipmentItem, quantity: number) =>
      setPicked(setQuantity(cart, item, quantity)),
    retry: () => void query.refetch(),
    clear: () => setPicked({}),
  }
}
