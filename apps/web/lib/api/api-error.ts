import { isAxiosError } from "axios"
import type { AxiosResponse } from "axios"
import type { ReservationErrorBody } from "@workspace/shared"

/** Pulls the NestJS `message` out of an Axios error, falling back to a generic line. */
function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (error instanceof ReservationApiError) return error.message
  if (isAxiosError<{ message?: string | string[] }>(error)) {
    const message = error.response?.data?.message
    if (Array.isArray(message)) return message.join(" ")
    if (typeof message === "string" && message.length > 0) return message
  }
  return fallback
}

export { getApiErrorMessage }

/** Preserve the API code and conflict location for reservation recovery screens. */
export class ReservationApiError extends Error {
  constructor(readonly body: ReservationErrorBody) {
    super(body.message)
    this.name = "ReservationApiError"
  }
  get code() {
    return this.body.code
  }
  get statusCode() {
    return this.body.statusCode
  }
}
export async function reservationRequest<T>(
  request: () => Promise<AxiosResponse<T>>
): Promise<T> {
  try {
    return (await request()).data
  } catch (error: unknown) {
    if (isAxiosError<ReservationErrorBody>(error)) {
      const body = error.response?.data
      if (
        body &&
        typeof body.code === "string" &&
        typeof body.message === "string" &&
        typeof body.statusCode === "number"
      )
        throw new ReservationApiError(body)
    }
    throw error
  }
}
