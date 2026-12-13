import type { PlatformAccessResponse } from "@workspace/shared"
import { apiClient } from "@/lib/axios"

async function getPlatformAccess(): Promise<PlatformAccessResponse> {
  const response = await apiClient.get<PlatformAccessResponse>(
    "/v1/me/platform-access"
  )
  return response.data
}

export { getPlatformAccess }
