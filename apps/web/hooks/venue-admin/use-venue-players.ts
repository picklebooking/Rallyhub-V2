"use client"

import {
  keepPreviousData,
  useMutation,
  useQuery,
} from "@tanstack/react-query"
import type { VenuePlayersQuery } from "@workspace/shared"
import { toast } from "sonner"

import { exportVenuePlayers, getVenuePlayers } from "@/lib/api/players"
import { saveBlob } from "@/lib/download-blob"

function useVenuePlayers(
  venueId: string | undefined,
  query: VenuePlayersQuery
) {
  return useQuery({
    queryKey: ["venue-players", venueId ?? "", query],
    queryFn: () => getVenuePlayers(venueId as string, query),
    enabled: !!venueId,
    // Keep the rows on screen while the next page or search loads, but never
    // show one venue's players under another.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[1] === venueId
        ? keepPreviousData(previous)
        : undefined,
    staleTime: 30_000,
    retry: false,
  })
}

function useExportPlayers(venueId: string | undefined) {
  return useMutation({
    mutationFn: (query: Pick<VenuePlayersQuery, "tab" | "search">) =>
      exportVenuePlayers(venueId as string, query),
    retry: false,
    onSuccess: (blob) => saveBlob(blob, "players.csv"),
    onError: () => toast.error("Couldn’t export players."),
  })
}

export { useExportPlayers, useVenuePlayers }
