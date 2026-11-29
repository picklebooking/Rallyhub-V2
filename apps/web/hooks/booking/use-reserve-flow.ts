"use client"
import { useRef, useState } from "react"
import { useRouter } from "next/navigation"
import type { PublicVenueResponse } from "@workspace/shared"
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
  selection: ReturnType<typeof useVenueSelection>
) {
  const router = useRouter()
  const session = authClient.useSession()
  const create = useCreateReservation(venue.id)
  const submitting = useRef(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [openPlay, setOpenPlay] = useState(false)
  const allowOpenPlay = canOfferOpenPlay(selection.selected, venue)
  const enabled =
    venue.bookingReady &&
    !!selection.availability.data?.bookingReady &&
    selection.selected.length > 0 &&
    selection.converted.errors.length === 0 &&
    !selection.availability.isFetching &&
    !session.isPending &&
    !isSubmitting
  async function reserve(): Promise<void> {
    // Synchronous guard closes the gap before React renders the disabled button.
    // A duplicate click sends no request and never creates a conflict banner.
    if (submitting.current || !enabled) return
    submitting.current = true
    setIsSubmitting(true)
    setError(null)
    if (!session.data) {
      savePendingSelection(venue.slug, selection.day.iso, selection.selected)
      const returnTo = `/venues/${venue.slug}?date=${selection.day.iso}&resume=1`
      router.push(`/sign-in?returnTo=${encodeURIComponent(returnTo)}`)
      return
    }
    try {
      const body = selectionToItems(selection.selected, venue)
      const reservation = await create.mutateAsync({
        items: body.items,
        ...(openPlay && allowOpenPlay ? { openPlay: { isPublic: true } } : {}),
      })
      clearPendingSelection()
      router.push(
        `/bookings/confirmed?ref=${encodeURIComponent(reservation.reference)}`
      )
      // Keep disabled until navigation unmounts the screen after a successful response.
    } catch (failure: unknown) {
      if (isEmailNotVerifiedError(failure)) {
        // Keep the slots; the verify page links back to this resume URL.
        savePendingSelection(venue.slug, selection.day.iso, selection.selected)
        router.push(
          verifyEmailHref(
            `/venues/${venue.slug}?date=${selection.day.iso}&resume=1`
          )
        )
        return
      }
      if (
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
  }
}
