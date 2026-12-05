"use client"

import { useMutation } from "@tanstack/react-query"
import type { ExportVenueReservationsQuery } from "@workspace/shared"
import { toast } from "sonner"

import { getApiErrorMessage } from "@/lib/api/api-error"
import { exportVenueReservations } from "@/lib/api/venue-admin"

/** Saves the blob through a temporary link, then frees the object URL. */
function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

/** Downloads every booking that matches the current filters as a CSV. */
function useExportBookings(venueId: string | undefined) {
  return useMutation({
    mutationFn: (query: ExportVenueReservationsQuery) =>
      exportVenueReservations(venueId as string, query),
    retry: false,
    onSuccess: ({ blob, filename, truncated }) => {
      saveBlob(blob, filename)
      if (truncated)
        toast.warning(
          "Exported the first 5,000 bookings. Narrow the filters to get the rest."
        )
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Couldn’t export bookings.")),
  })
}

export { useExportBookings }
