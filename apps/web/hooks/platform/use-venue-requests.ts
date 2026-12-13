"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  listVenueRequests,
  setVenueRequestHandled,
} from "@/lib/api/venue-requests"

/** The list holds names and emails, so it is dropped as soon as the page is left. */
function useVenueRequests(userId: string) {
  return useQuery({
    queryKey: ["platform", "venue-requests", userId],
    queryFn: listVenueRequests,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  })
}

function useSetVenueRequestHandled() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, handled }: { id: string; handled: boolean }) =>
      setVenueRequestHandled(id, handled),
    retry: false,
    onSuccess: () =>
      client.invalidateQueries({ queryKey: ["platform", "venue-requests"] }),
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export { useSetVenueRequestHandled, useVenueRequests }
