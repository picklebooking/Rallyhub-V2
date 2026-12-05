import type {
  ActivityLogFiltersResponse,
  ListActivityLogQuery,
  ListActivityLogResponse,
} from "@workspace/shared"
import { isAxiosError } from "axios"

import { apiClient } from "@/lib/axios"
import {
  filenameFromDisposition,
  readBlobErrorBody,
} from "@/lib/venue-admin/request-paths"

const base = (tenantId: string): string =>
  `/v1/tenants/${encodeURIComponent(tenantId)}/activity-log`

export async function getActivityLog(
  tenantId: string,
  query: ListActivityLogQuery
): Promise<ListActivityLogResponse> {
  const { data } = await apiClient.get<ListActivityLogResponse>(
    base(tenantId),
    {
      params: query,
    }
  )
  return data
}

export async function getActivityFilters(
  tenantId: string
): Promise<ActivityLogFiltersResponse> {
  const { data } = await apiClient.get<ActivityLogFiltersResponse>(
    `${base(tenantId)}/filters`
  )
  return data
}

export type ActivityExport = {
  blob: Blob
  filename: string
  /** True when the server stopped at its row cap. */
  truncated: boolean
}

export async function exportActivityLog(
  tenantId: string,
  query: ListActivityLogQuery
): Promise<ActivityExport> {
  let response
  try {
    response = await apiClient.get<Blob>(`${base(tenantId)}/export`, {
      params: query,
      responseType: "blob",
    })
  } catch (error: unknown) {
    // The error body arrives as a Blob too; parse it so the message survives.
    if (isAxiosError(error) && error.response) {
      const body = await readBlobErrorBody(error.response.data)
      if (body !== undefined) error.response.data = body
    }
    throw error
  }
  return {
    blob: response.data,
    filename: filenameFromDisposition(
      response.headers["content-disposition"] as string | undefined,
      "activity-log.csv"
    ),
    truncated: response.headers["x-truncated"] === "true",
  }
}
