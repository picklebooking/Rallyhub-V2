import { isAxiosError } from "axios"
import type {
  SaveVenueClosureRequest,
  VenueClosure,
  VenueClosureConflict,
} from "@workspace/shared"

import { apiClient } from "@/lib/axios"

/** Thrown when a closure would overlap bookings; carries their references. */
class ClosureConflictError extends Error {
  constructor(
    message: string,
    readonly references: string[]
  ) {
    super(message)
    this.name = "ClosureConflictError"
  }
}

type ConflictBody = Partial<VenueClosureConflict> & { message?: string }

async function closureRequest<T>(
  request: () => Promise<{ data: T }>
): Promise<T> {
  try {
    return (await request()).data
  } catch (error: unknown) {
    if (isAxiosError<ConflictBody>(error)) {
      const body = error.response?.data
      if (body?.code === "CLOSURE_BOOKING_CONFLICT") {
        throw new ClosureConflictError(
          body.message ??
            "Resolve affected bookings before saving this closure.",
          body.references ?? []
        )
      }
    }
    throw error
  }
}

const base = (venueId: string): string =>
  `/v1/venues/${encodeURIComponent(venueId)}/closures`

function listVenueClosures(
  venueId: string,
  from: string,
  to: string
): Promise<VenueClosure[]> {
  return closureRequest(() =>
    apiClient.get<VenueClosure[]>(base(venueId), { params: { from, to } })
  )
}

function createVenueClosure(
  venueId: string,
  input: SaveVenueClosureRequest
): Promise<VenueClosure> {
  return closureRequest(() =>
    apiClient.post<VenueClosure>(base(venueId), input)
  )
}

function updateVenueClosure(
  venueId: string,
  closureId: string,
  input: SaveVenueClosureRequest
): Promise<VenueClosure> {
  return closureRequest(() =>
    apiClient.patch<VenueClosure>(`${base(venueId)}/${closureId}`, input)
  )
}

function deleteVenueClosure(
  venueId: string,
  closureId: string
): Promise<VenueClosure> {
  return closureRequest(() =>
    apiClient.delete<VenueClosure>(`${base(venueId)}/${closureId}`)
  )
}

export {
  ClosureConflictError,
  createVenueClosure,
  deleteVenueClosure,
  listVenueClosures,
  updateVenueClosure,
}
