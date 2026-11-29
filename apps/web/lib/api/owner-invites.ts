import { isAxiosError } from "axios"
import type { AxiosResponse } from "axios"
import type {
  PreviewOwnerInviteRequest,
  PreviewOwnerInviteResponse,
  RedeemOwnerInviteRequest,
  RedeemOwnerInviteResponse,
} from "@workspace/shared"
import { apiClient } from "@/lib/axios"

/** Keeps the API's invite `code` so screens can explain exactly what went wrong. */
class OwnerInviteApiError extends Error {
  constructor(
    readonly code: string | null,
    readonly statusCode: number,
    message: string
  ) {
    super(message)
    this.name = "OwnerInviteApiError"
  }
}

async function inviteRequest<T>(
  request: () => Promise<AxiosResponse<T>>
): Promise<T> {
  try {
    return (await request()).data
  } catch (error: unknown) {
    if (
      isAxiosError<{ code?: unknown; message?: unknown }>(error) &&
      error.response
    ) {
      const { data, status } = error.response
      const message = Array.isArray(data?.message)
        ? data.message.join(" ")
        : typeof data?.message === "string"
          ? data.message
          : "Request failed."
      throw new OwnerInviteApiError(
        typeof data?.code === "string" ? data.code : null,
        status,
        message
      )
    }
    throw error
  }
}

function previewOwnerInvite(
  body: PreviewOwnerInviteRequest
): Promise<PreviewOwnerInviteResponse> {
  return inviteRequest(() =>
    apiClient.post<PreviewOwnerInviteResponse>(
      "/v1/owner-invites/preview",
      body
    )
  )
}

function redeemOwnerInvite(
  body: RedeemOwnerInviteRequest
): Promise<RedeemOwnerInviteResponse> {
  return inviteRequest(() =>
    apiClient.post<RedeemOwnerInviteResponse>("/v1/owner-invites/redeem", body)
  )
}

export { OwnerInviteApiError, previewOwnerInvite, redeemOwnerInvite }
