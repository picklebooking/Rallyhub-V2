"use client"

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import { setOpenPlayVisibility } from "@/lib/api/open-play"
import { getVenueOpenPlay } from "@/lib/api/venue-open-play"

function useVenueOpenPlay(
  venueId: string | undefined,
  from: string,
  to: string
) {
  return useQuery({
    queryKey: ["venue-open-play", venueId ?? "", from, to] as const,
    queryFn: () => getVenueOpenPlay(venueId as string, from, to),
    enabled: !!venueId,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    retry: false,
  })
}

type VisibilityChange = { bookingId: string; isPublic: boolean }

/** Venue staff list a game publicly or keep it link-only. */
function useSetOpenPlayVisibility(venueId: string | undefined) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ bookingId, isPublic }: VisibilityChange) =>
      setOpenPlayVisibility(bookingId, { isPublic }),
    retry: false,
    onSuccess: (_data, { isPublic }) => {
      void client.invalidateQueries({
        queryKey: ["venue-open-play", venueId ?? ""],
      })
      toast.success(isPublic ? "Game listed publicly" : "Game is now link only")
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Couldn’t update visibility.")),
  })
}

export { useSetOpenPlayVisibility, useVenueOpenPlay }
