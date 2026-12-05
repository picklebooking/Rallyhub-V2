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
  reconcileCart,
  setQuantity,
  type EquipmentCart,
} from "@/lib/booking/equipment-cart"

const NO_ITEMS: readonly PublicEquipmentItem[] = []

/**
 * Optional rentals for the current court selection. Free units follow the
 * selected time window; the cart is trimmed when stock drops.
 */
export function useEquipmentCart(
  slug: string,
  items: readonly ReservationItemRequest[]
) {
  const window = cartWindow(items)
  const query = usePublicEquipment(slug, window)
  const [picked, setPicked] = useState<EquipmentCart>({})
  const catalog = query.data?.enabled ? query.data.items : NO_ITEMS
  const offered = !!query.data?.enabled && catalog.length > 0
  // Derived, not synced: the cart never holds more than is free right now.
  // While a new window loads, keep the last result instead of trimming to it.
  const cart = useMemo(
    () => (query.isPlaceholderData ? picked : reconcileCart(picked, catalog)),
    [picked, catalog, query.isPlaceholderData]
  )
  const subtotal = useMemo(() => cartSubtotal(cart, catalog), [cart, catalog])

  return {
    query,
    catalog,
    offered,
    cart,
    subtotal,
    hasItems: Object.keys(cart).length > 0,
    request: cartToRequest(cart),
    setQuantity: (item: PublicEquipmentItem, quantity: number) =>
      setPicked(setQuantity(cart, item, quantity)),
    clear: () => setPicked({}),
  }
}
