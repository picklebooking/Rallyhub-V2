"use client"
import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import type { PublicVenueResponse } from "@workspace/shared"
import type { useEquipmentCart } from "./use-equipment-cart"
import { authClient } from "@/lib/auth/auth-client"
import { getApiErrorMessage, ReservationApiError } from "@/lib/api/api-error"
import {
  isEmailNotVerifiedError,
  verifyEmailHref,
} from "@/lib/auth/email-verification"
import {
  canOfferOpenPlay,
  clearPendingSelection,
  reconcileSelection,
  savePendingSelection,
} from "@/lib/booking/pending-selection"
import { selectionToItems } from "@/lib/booking/selection"
import { useCreateReservation } from "@/hooks/reservations/use-reservation-mutations"
import type { useVenueSelection } from "./use-venue-selection"
export function useReserveFlow(
  venue: PublicVenueResponse,
  selection: ReturnType<typeof useVenueSelection>,
  equipment: ReturnType<typeof useEquipmentCart>
) {
  const router = useRouter()
  const session = authClient.useSession()
  const create = useCreateReservation(venue.id)
  const submitting = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [openPlay, setOpenPlay] = useState(false)
  const [equipmentProblemId, setEquipmentProblemId] = useState<string | null>(
    null
  )
  const { restoredPicks } = selection
  const [appliedPicks, setAppliedPicks] = useState(restoredPicks)
  // Adjust state while rendering (not in an effect) when saved picks come back.
  if (restoredPicks !== appliedPicks) {
    setAppliedPicks(restoredPicks)
    if (restoredPicks) setOpenPlay(restoredPicks.openPlay)
  }
  const allowOpenPlay = canOfferOpenPlay(selection.selected, venue)
  const enabled =
    venue.bookingReady &&
    venue.acceptingBookings &&
    !!selection.availability.data?.bookingReady &&
    selection.selected.length > 0 &&
    selection.converted.errors.length === 0 &&
    !selection.availability.isFetching &&
    // Selected rentals must be confirmed free for the current window first;
    // a failed stock check blocks checkout instead of dropping the rentals.
    !equipment.unverified &&
    !(equipment.hasItems && equipment.query.isFetching) &&
    !session.isPending &&
    !isSubmitting
  function savePicks(): void {
    savePendingSelection({
      slug: venue.slug,
      date: selection.day.iso,
      cells: selection.selected,
      equipment: equipment.cart,
      openPlay: openPlay && allowOpenPlay,
    })
  }
  async function reserve(): Promise<void> {
    // Synchronous guard closes the gap before React renders the disabled button.
    // A duplicate click sends no request and never creates a conflict banner.
    if (submitting.current || !enabled) return
    submitting.current = true
    setIsSubmitting(true)
    setError(null)
    setEquipmentProblemId(null)
    if (!session.data) {
      savePicks()
      const returnTo = `/venues/${venue.slug}?date=${selection.day.iso}&resume=1`
      router.push(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`)
      return
    }
    try {
      const body = selectionToItems(selection.selected, venue)
      const reservation = await create.mutateAsync({
        items: body.items,
        ...(openPlay && allowOpenPlay ? { openPlay: { isPublic: true } } : {}),
        ...(equipment.request.length ? { equipment: equipment.request } : {}),
      })
      clearPendingSelection(venue.slug, selection.day.iso)
      router.push(
        `/bookings/confirmed?ref=${encodeURIComponent(reservation.reference)}`
      )
      // Keep disabled until navigation unmounts the screen after a successful response.
    } catch (failure: unknown) {
      if (isEmailNotVerifiedError(failure)) {
        // Keep the picks; the verify page links back to this resume URL.
        savePicks()
        router.push(
          verifyEmailHref(
            `/venues/${venue.slug}?date=${selection.day.iso}&resume=1`
          )
        )
        return
      }
      if (
        failure instanceof ReservationApiError &&
        (failure.code === "EQUIPMENT_UNAVAILABLE" ||
          failure.code === "EQUIPMENT_DISABLED")
      ) {
        const id = failure.body.equipmentId ?? null
        const name = equipment.catalog.find((item) => item.id === id)?.name
        setEquipmentProblemId(id)
        setError(
          failure.code === "EQUIPMENT_DISABLED"
            ? "This venue stopped renting equipment, so we removed it. Reserve again to book your court."
            : `${name ?? "Some equipment"} isn't available in that quantity anymore. Change it and reserve again.`
        )
        // Fresh stock trims the cart to what is still free.
        await equipment.query.refetch()
      } else if (
        failure instanceof ReservationApiError &&
        failure.code === "SLOT_TAKEN"
      ) {
        const court =
          venue.courts.find((c) => c.id === failure.body.courtId)?.name ??
          "A selected court"
        const time = failure.body.start
          ? new Intl.DateTimeFormat("en-PH", {
              timeZone: venue.timezone,
              hour: "numeric",
              minute: "2-digit",
            }).format(new Date(failure.body.start))
          : "your selected time"
        setError(
          `${court} at ${time} was taken. Check the remaining times and reserve again.`
        )
        const fresh = await selection.availability.refetch()
        if (fresh.data)
          selection.setSelection(
            reconcileSelection(selection.selected, fresh.data).cells
          )
      } else setError(getApiErrorMessage(failure))
      submitting.current = false
      setIsSubmitting(false)
    }
  }
  return {
    reserve,
    enabled,
    isSubmitting,
    error,
    openPlay,
    setOpenPlay,
    allowOpenPlay,
    equipmentProblemId,
  }
}
