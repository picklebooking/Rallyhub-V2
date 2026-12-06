import type { PublicVenueResponse } from "@workspace/shared"

import type { useEquipmentCart } from "@/hooks/booking/use-equipment-cart"
import type { useReserveFlow } from "@/hooks/booking/use-reserve-flow"
import type { useVenueSelection } from "@/hooks/booking/use-venue-selection"

/**
 * Everything the booking steps share, built once in VenueContent. Step
 * components read from it and call its handlers; they own no booking state
 * beyond local UI state (open popovers, which court tab is showing).
 */
type BookingContext = {
  venue: PublicVenueResponse
  selection: ReturnType<typeof useVenueSelection>
  equipment: ReturnType<typeof useEquipmentCart>
  flow: ReturnType<typeof useReserveFlow>
  /** Court slots plus rentals, formatted. Display only; the server prices the booking. */
  total: string | undefined
  /** Number of selected one-hour slots. */
  count: number
  /** The Add-ons step is shown (rentals offered, a stock error to retry, or Open Play allowed). */
  hasAddons: boolean
}

type BookingStepProps = { ctx: BookingContext }

export type { BookingContext, BookingStepProps }
