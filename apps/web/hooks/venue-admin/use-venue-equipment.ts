"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import type { SaveEquipmentRequest } from "@workspace/shared"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import {
  createEquipment,
  listVenueEquipment,
  removeEquipment,
  setEquipmentActive,
  setEquipmentRental,
  updateEquipment,
} from "@/lib/api/venue-equipment"
import { venueKeys } from "@/lib/queries/venue-keys"

const equipmentKey = (venueId: string) => venueKeys.equipment(venueId)

/** Catalog edits change what players see at checkout too. */
function refresh(client: QueryClient, venueId: string): Promise<unknown> {
  return Promise.all([
    client.invalidateQueries({ queryKey: equipmentKey(venueId) }),
    client.invalidateQueries({ queryKey: venueKeys.publicEquipment }),
  ])
}

function useVenueEquipment(venueId: string | undefined) {
  return useQuery({
    queryKey: equipmentKey(venueId ?? ""),
    queryFn: () => listVenueEquipment(venueId as string),
    enabled: !!venueId,
    staleTime: 30_000,
    retry: false,
  })
}

/** Errors are left to the dialog so field conflicts (duplicate name) show inline. */
function useSaveEquipment(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (args: {
      equipmentId?: string
      input: SaveEquipmentRequest
    }) =>
      args.equipmentId
        ? updateEquipment(venueId, args.equipmentId, args.input)
        : createEquipment(venueId, args.input),
    retry: false,
    onSuccess: (_item, args) => {
      toast.success(args.equipmentId ? "Equipment updated" : "Equipment added")
      return refresh(client, venueId)
    },
  })
}

function useSetEquipmentActive(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (args: { equipmentId: string; isActive: boolean }) =>
      setEquipmentActive(venueId, args.equipmentId, args.isActive),
    retry: false,
    onSuccess: () => refresh(client, venueId),
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

function useRemoveEquipment(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (equipmentId: string) => removeEquipment(venueId, equipmentId),
    retry: false,
    onSuccess: (result) => {
      toast.success(
        result.outcome === "archived"
          ? "Equipment removed. Past bookings still show it."
          : "Equipment removed"
      )
      return refresh(client, venueId)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

function useSetEquipmentRental(venueId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (enabled: boolean) => setEquipmentRental(venueId, enabled),
    retry: false,
    onSuccess: (result) => {
      toast.success(
        result.enabled ? "Equipment rental is on" : "Equipment rental is off"
      )
      return refresh(client, venueId)
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })
}

export {
  useRemoveEquipment,
  useSaveEquipment,
  useSetEquipmentActive,
  useSetEquipmentRental,
  useVenueEquipment,
}
