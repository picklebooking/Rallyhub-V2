"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import type { CreateHostedGameRequest } from "@workspace/shared"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import { setOpenPlayVisibility } from "@/lib/api/open-play"
import {
  cancelVenueGame,
  createHostedGame,
  getVenueOpenPlay,
} from "@/lib/api/venue-open-play"
import { invalidateVenueSchedule } from "@/lib/queries/invalidate-venue"
import { keepPreviousForVenue } from "@/lib/queries/keep-previous-for-venue"

function useVenueOpenPlay(
  venueId: string | undefined,
  from: string,
  to: string
) {
  return useQuery({
    queryKey: ["venue-open-play", venueId ?? "", from, to] as const,
    queryFn: () => getVenueOpenPlay(venueId as string, from, to),
    enabled: !!venueId,
    placeholderData: keepPreviousForVenue(venueId),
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
      void client.invalidateQueries({ queryKey: ["open-play"] })
      toast.success(isPublic ? "Game listed publicly" : "Game is now link only")
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Couldn’t update visibility.")),
  })
}

/** A hosted game, or cancelling one, also changes the calendar and dashboard. */
function refreshGames(client: QueryClient, venueId: string) {
  return Promise.all([
    client.invalidateQueries({ queryKey: ["venue-open-play", venueId] }),
    client.invalidateQueries({ queryKey: ["venue-reservations", venueId] }),
    client.invalidateQueries({ queryKey: ["open-play"] }),
    invalidateVenueSchedule(client, venueId),
  ])
}

const createGameKey = (venueId: string) =>
  ["create-hosted-game", venueId] as const

/** Errors stay with the dialog so it can show slot conflicts inline. */
function useCreateHostedGame(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: createGameKey(venueId),
    mutationFn: (body: CreateHostedGameRequest) =>
      createHostedGame(venueId, body),
    retry: false,
    onSuccess: () => {
      toast.success("Game created")
      return refreshGames(client, venueId)
    },
  })
}

function useCancelVenueGame(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (bookingId: string) => cancelVenueGame(venueId, bookingId),
    retry: false,
    onSuccess: () => {
      toast.success("Game cancelled")
      return refreshGames(client, venueId)
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Couldn’t cancel this game."))
      return refreshGames(client, venueId)
    },
  })
}

export {
  createGameKey,
  useCancelVenueGame,
  useCreateHostedGame,
  useSetOpenPlayVisibility,
  useVenueOpenPlay,
}
