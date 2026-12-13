import type {
  CreateVenueRequestRequest,
  ListVenueRequestsResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"

const ADMIN_PATH = "/v1/admin/venue-requests"

async function createVenueRequest(
  body: CreateVenueRequestRequest
): Promise<void> {
  await apiClient.post("/v1/venue-requests", body)
}

async function listVenueRequests(): Promise<ListVenueRequestsResponse> {
  const { data } = await apiClient.get<ListVenueRequestsResponse>(ADMIN_PATH)
  return data
}

async function setVenueRequestHandled(
  id: string,
  handled: boolean
): Promise<void> {
  await apiClient.patch(`${ADMIN_PATH}/${encodeURIComponent(id)}`, { handled })
}

export { createVenueRequest, listVenueRequests, setVenueRequestHandled }
