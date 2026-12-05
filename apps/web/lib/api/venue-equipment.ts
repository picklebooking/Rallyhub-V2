import type {
  EquipmentItem,
  EquipmentRentalSettingResponse,
  RemoveEquipmentResponse,
  SaveEquipmentRequest,
  VenueEquipmentResponse,
} from "@workspace/shared"

import { apiClient } from "@/lib/axios"

const venueBase = (venueId: string): string =>
  `/v1/venues/${encodeURIComponent(venueId)}`
const itemPath = (venueId: string, equipmentId: string): string =>
  `${venueBase(venueId)}/equipment/${encodeURIComponent(equipmentId)}`

async function listVenueEquipment(
  venueId: string
): Promise<VenueEquipmentResponse> {
  const { data } = await apiClient.get<VenueEquipmentResponse>(
    `${venueBase(venueId)}/equipment`
  )
  return data
}

async function createEquipment(
  venueId: string,
  input: SaveEquipmentRequest
): Promise<EquipmentItem> {
  const { data } = await apiClient.post<EquipmentItem>(
    `${venueBase(venueId)}/equipment`,
    input
  )
  return data
}

async function updateEquipment(
  venueId: string,
  equipmentId: string,
  input: SaveEquipmentRequest
): Promise<EquipmentItem> {
  const { data } = await apiClient.patch<EquipmentItem>(
    itemPath(venueId, equipmentId),
    input
  )
  return data
}

async function setEquipmentActive(
  venueId: string,
  equipmentId: string,
  isActive: boolean
): Promise<EquipmentItem> {
  const { data } = await apiClient.put<EquipmentItem>(
    `${itemPath(venueId, equipmentId)}/active`,
    { isActive }
  )
  return data
}

async function removeEquipment(
  venueId: string,
  equipmentId: string
): Promise<RemoveEquipmentResponse> {
  const { data } = await apiClient.delete<RemoveEquipmentResponse>(
    itemPath(venueId, equipmentId)
  )
  return data
}

async function setEquipmentRental(
  venueId: string,
  enabled: boolean
): Promise<EquipmentRentalSettingResponse> {
  const { data } = await apiClient.put<EquipmentRentalSettingResponse>(
    `${venueBase(venueId)}/equipment-rental`,
    { enabled }
  )
  return data
}

export {
  createEquipment,
  listVenueEquipment,
  removeEquipment,
  setEquipmentActive,
  setEquipmentRental,
  updateEquipment,
}
