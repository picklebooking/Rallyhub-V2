"use client"

import { useCallback } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"

import { useManagedVenues } from "@/hooks/venue-admin/use-venue-admin"
import { resolveVenueId } from "@/lib/venue-admin/selected-venue"

/** The venue every workspace page acts on; kept in the `?venue=` search param. */
function useSelectedVenue() {
  const managed = useManagedVenues()
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const venues = managed.data?.venues ?? []
  const venueId = resolveVenueId(venues, params.get("venue"))
  const venue = venues.find((v) => v.id === venueId)

  const setVenueId = useCallback(
    (next: string) => {
      const query = new URLSearchParams(params.toString())
      query.set("venue", next)
      router.replace(`${pathname}?${query.toString()}`)
    },
    [params, pathname, router]
  )

  return {
    venues,
    venue,
    setVenueId,
    isPending: managed.isPending,
    isError: managed.isError,
  }
}

export { useSelectedVenue }
