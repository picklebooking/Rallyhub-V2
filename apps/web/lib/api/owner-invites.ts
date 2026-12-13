import { isAxiosError } from "axios"
import type { AxiosResponse } from "axios"
import type {
  CreateOwnerInviteRequest,
  CreateOwnerInviteResponse,
  ListOwnerInvitesResponse,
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

const ADMIN_PATH = "/v1/admin/owner-invites"
/** A stalled write must end: the dialog cannot be dismissed while it runs. */
const ADMIN_WRITE_TIMEOUT_MS = 30_000

function listOwnerInvites(): Promise<ListOwnerInvitesResponse> {
  return inviteRequest(() =>
    apiClient.get<ListOwnerInvitesResponse>(ADMIN_PATH)
  )
}

/** Not a TanStack mutation on purpose: the token must never be cached. */
function createOwnerInvite(
  body: CreateOwnerInviteRequest
): Promise<CreateOwnerInviteResponse> {
  return inviteRequest(() =>
    apiClient.post<CreateOwnerInviteResponse>(ADMIN_PATH, body, {
      timeout: ADMIN_WRITE_TIMEOUT_MS,
    })
  )
}

function revokeOwnerInvite(id: string): Promise<void> {
  return inviteRequest(() =>
    apiClient.delete<void>(`${ADMIN_PATH}/${encodeURIComponent(id)}`, {
      timeout: ADMIN_WRITE_TIMEOUT_MS,
    })
  )
}

/** HTTP status of a failed invite call; null when nothing came back. */
function inviteErrorStatus(error: unknown): number | null {
  return error instanceof OwnerInviteApiError ? error.statusCode : null
}

export {
  createOwnerInvite,
  inviteErrorStatus,
  listOwnerInvites,
  OwnerInviteApiError,
  previewOwnerInvite,
  redeemOwnerInvite,
  revokeOwnerInvite,
}
